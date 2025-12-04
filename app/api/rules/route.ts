import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const supabase = await createClient();
  
  const { searchParams } = new URL(request.url);
  const zoneType = searchParams.get('zone_type');

  let query = supabase
    .from('rules')
    .select('*')
    .eq('is_active', true)
    .order('slug', { ascending: true });

  if (zoneType) {
    query = query.eq('zone_type', zoneType);
  }

  const { data: rules, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(rules);
}

export async function POST(request: Request) {
  const supabase = await createClient();
  
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: userData } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single();

  if (userData?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
  }

  const body = await request.json();
  const { slug, label, description, params_json, zone_type, code_reference } = body;

  const { data: rule, error } = await supabase
    .from('rules')
    .insert([
      {
        slug,
        label,
        description,
        params_json,
        zone_type,
        code_reference,
      },
    ])
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(rule, { status: 201 });
}
