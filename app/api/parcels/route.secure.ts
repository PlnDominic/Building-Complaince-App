/**
 * Secure Parcels API Route - Example with full security implementation
 * This demonstrates best practices for:
 * - Authentication and authorization
 * - Input validation and sanitization
 * - Rate limiting
 * - Type safety
 * - Error handling
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireAuth, optionalAuth } from '@/lib/middleware/auth';
import {
  validateRequiredFields,
  isValidGeoJSON,
  isValidUUID,
  sanitizeString,
  isValidEmail,
  checkRateLimit,
  getClientIP,
  validationError,
} from '@/lib/middleware/validation';
import type { CreateParcelRequest, ParcelResponse, ApiError } from '@/lib/types/api';

export async function GET(request: NextRequest) {
  try {
    // Rate limiting
    const clientIP = getClientIP(request);
    const rateLimit = checkRateLimit(clientIP, 100, 60000);
    
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' } as ApiError,
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': '100',
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': new Date(rateLimit.resetTime).toISOString(),
          },
        }
      );
    }
    
    // Optional authentication for GET (some parcels may be public)
    const { user } = await optionalAuth(request);
    
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('project_id');
    
    // Validate project_id if provided
    if (projectId && !isValidUUID(projectId)) {
      return validationError('Invalid project_id format');
    }
    
    let query = supabase
      .from('parcels')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (projectId) {
      query = query.eq('project_id', projectId);
    }
    
    // If user is not authenticated, only show public parcels
    if (!user) {
      query = query.eq('is_public', true);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        {
          error: process.env.NODE_ENV === 'production' 
            ? 'Failed to fetch parcels' 
            : error.message,
        } as ApiError,
        { status: 500 }
      );
    }
    
    return NextResponse.json(data || [], {
      headers: {
        'X-RateLimit-Remaining': String(rateLimit.remaining),
      },
    });
  } catch (error) {
    console.error('Unexpected error in GET /api/parcels:', error);
    return NextResponse.json(
      { error: 'Internal server error' } as ApiError,
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting (stricter for POST)
    const clientIP = getClientIP(request);
    const rateLimit = checkRateLimit(`POST:${clientIP}`, 20, 60000);
    
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' } as ApiError,
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': '20',
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': new Date(rateLimit.resetTime).toISOString(),
          },
        }
      );
    }
    
    // Required authentication for POST
    const authResult = await requireAuth(request);
    if (authResult.error) return authResult.error;
    
    const supabase = await createClient();
    const body = await request.json();
    
    // Support both single object and array
    const parcelsToInsert: CreateParcelRequest[] = Array.isArray(body) ? body : [body];
    
    // Validate each parcel
    const validationErrors: string[] = [];
    const validatedParcels: CreateParcelRequest[] = [];
    
    for (let i = 0; i < parcelsToInsert.length; i++) {
      const parcel = parcelsToInsert[i];
      
      // Validate required fields
      const { valid, missingFields } = validateRequiredFields(parcel, [
        'project_id',
        'geom',
        'plot_number',
      ]);
      
      if (!valid) {
        validationErrors.push(
          `Parcel ${i}: Missing required fields: ${missingFields.join(', ')}`
        );
        continue;
      }
      
      // Validate types
      if (!isValidUUID(parcel.project_id)) {
        validationErrors.push(`Parcel ${i}: Invalid project_id format`);
        continue;
      }
      
      if (!isValidGeoJSON(parcel.geom)) {
        validationErrors.push(`Parcel ${i}: Invalid geometry format`);
        continue;
      }
      
      // Validate email if provided
      if (parcel.owner_email && !isValidEmail(parcel.owner_email)) {
        validationErrors.push(`Parcel ${i}: Invalid email format`);
        continue;
      }
      
      // Sanitize string inputs
      validatedParcels.push({
        ...parcel,
        plot_number: sanitizeString(parcel.plot_number),
        address: parcel.address ? sanitizeString(parcel.address) : undefined,
        owner_name: parcel.owner_name ? sanitizeString(parcel.owner_name) : undefined,
        owner_contact: parcel.owner_contact ? sanitizeString(parcel.owner_contact) : undefined,
        land_use: parcel.land_use ? sanitizeString(parcel.land_use) : undefined,
      });
    }
    
    if (validationErrors.length > 0) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationErrors.join('; ') } as ApiError,
        { status: 400 }
      );
    }
    
    if (validatedParcels.length === 0) {
      return validationError('No valid parcels to insert');
    }
    
    // Insert parcels
    const { data, error } = await supabase
      .from('parcels')
      .insert(
        validatedParcels.map((parcel) => ({
          project_id: parcel.project_id,
          geom: parcel.geom,
          zone_type: parcel.zone_type || 'residential',
          address: parcel.address,
          plot_number: parcel.plot_number,
          owner_name: parcel.owner_name,
          owner_contact: parcel.owner_contact,
          owner_email: parcel.owner_email,
          land_use: parcel.land_use,
          area_m2: parcel.area_m2,
        }))
      )
      .select();
    
    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        {
          error: process.env.NODE_ENV === 'production' 
            ? 'Failed to create parcels' 
            : error.message,
        } as ApiError,
        { status: 500 }
      );
    }
    
    return NextResponse.json(data as ParcelResponse[], {
      status: 201,
      headers: {
        'X-RateLimit-Remaining': String(rateLimit.remaining),
      },
    });
  } catch (error) {
    console.error('Unexpected error in POST /api/parcels:', error);
    return NextResponse.json(
      { error: 'Internal server error' } as ApiError,
      { status: 500 }
    );
  }
}
