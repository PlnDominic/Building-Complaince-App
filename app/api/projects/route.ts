import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/middleware/auth';
import { validateRequiredFields, sanitizeString, checkRateLimit, getClientIP } from '@/lib/middleware/validation';
import type { CreateProjectRequest, ProjectResponse, ApiError } from '@/lib/types/api';

export async function GET(request: NextRequest) {
  try {
    const clientIP = getClientIP(request);
    const rateLimit = checkRateLimit(clientIP, 100, 60000);
    
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' } as ApiError,
        { status: 429 }
      );
    }

    const authResult = await requireAuth(request);
    if (authResult.error) return authResult.error;

    const supabase = await createClient();
    const { data: projects, error } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { 
          error: process.env.NODE_ENV === 'production' 
            ? 'Failed to fetch projects' 
            : error.message 
        } as ApiError,
        { status: 500 }
      );
    }

    return NextResponse.json(projects as ProjectResponse[]);
  } catch (error) {
    console.error('Unexpected error in GET /api/projects:', error);
    return NextResponse.json(
      { error: 'Internal server error' } as ApiError,
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const clientIP = getClientIP(request);
    const rateLimit = checkRateLimit(`POST:${clientIP}`, 20, 60000);
    
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' } as ApiError,
        { status: 429 }
      );
    }

    const authResult = await requireAuth(request);
    if (authResult.error) return authResult.error;

    const body: CreateProjectRequest = await request.json();
    const { name, client, description } = body;

    // Validate required fields
    const { valid, missingFields } = validateRequiredFields(body, ['name']);
    if (!valid) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` } as ApiError,
        { status: 400 }
      );
    }

    // Sanitize inputs
    const sanitizedName = sanitizeString(name);
    if (!sanitizedName || sanitizedName.length < 3) {
      return NextResponse.json(
        { error: 'Project name must be at least 3 characters' } as ApiError,
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data: project, error } = await supabase
      .from('projects')
      .insert([
        {
          name: sanitizedName,
          client: client ? sanitizeString(client) : null,
          description: description ? sanitizeString(description) : null,
          created_by: authResult.user!.id,
          status: 'draft',
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { 
          error: process.env.NODE_ENV === 'production' 
            ? 'Failed to create project' 
            : error.message 
        } as ApiError,
        { status: 500 }
      );
    }

    return NextResponse.json(project as ProjectResponse, { status: 201 });
  } catch (error) {
    console.error('Unexpected error in POST /api/projects:', error);
    return NextResponse.json(
      { error: 'Internal server error' } as ApiError,
      { status: 500 }
    );
  }
}
