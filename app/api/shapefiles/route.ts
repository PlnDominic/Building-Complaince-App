import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get('project_id');

  let query = supabase
    .from('shapefile_uploads')
    .select('*')
    .order('created_at', { ascending: false });

  if (projectId) {
    query = query.eq('project_id', projectId);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  const body = await request.json();
  const { name, geojson, featureCount, project_id: projectId } = body ?? {};

  if (!name || !geojson) {
    return NextResponse.json({ error: 'Name and geojson are required.' }, { status: 400 });
  }

  const payload = {
    name,
    geojson,
    feature_count: featureCount ?? (Array.isArray(geojson?.features) ? geojson.features.length : 0),
    project_id: projectId ?? null,
    uploaded_by: authData?.user?.id ?? null,
  };

  const { data, error } = await supabase
    .from('shapefile_uploads')
    .insert(payload)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();

  const { searchParams } = new URL(request.url);
  let id = searchParams.get('id');

  if (!id) {
    const body = await request.json().catch(() => null);
    id = body?.id ?? null;
  }

  if (!id) {
    return NextResponse.json({ error: 'Shapefile id is required.' }, { status: 400 });
  }

  const { error } = await supabase
    .from('shapefile_uploads')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
