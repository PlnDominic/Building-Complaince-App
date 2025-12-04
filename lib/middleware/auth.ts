import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * Middleware to require authentication for API routes
 * Returns the authenticated user or an error response
 */
export async function requireAuth(request: NextRequest) {
  const supabase = await createClient();
  
  const { data: { user }, error } = await supabase.auth.getUser();
  
  if (error || !user) {
    return {
      user: null,
      error: NextResponse.json(
        { error: 'Unauthorized. Please log in to access this resource.' },
        { status: 401 }
      ),
    };
  }
  
  return { user, error: null };
}

/**
 * Check if user has admin role
 * Note: This requires a 'role' field in your user profile or metadata
 */
export async function requireAdmin(request: NextRequest) {
  const authResult = await requireAuth(request);
  
  if (authResult.error) {
    return authResult;
  }
  
  // Check user metadata for admin role
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', authResult.user!.id)
    .single();
  
  if (!profile || profile.role !== 'admin') {
    return {
      user: null,
      error: NextResponse.json(
        { error: 'Forbidden. Admin access required.' },
        { status: 403 }
      ),
    };
  }
  
  return authResult;
}

/**
 * Optional authentication - returns user if authenticated, but doesn't fail if not
 */
export async function optionalAuth(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  return { user: user || null };
}
