import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const supabase = await createClient();
  
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get('project_id');

  let query = supabase
    .from('parcels')
    .select('*');

  if (projectId) {
    query = query.eq('project_id', projectId);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data || []);
}

export async function POST(request: Request) {
  const supabase = await createClient();
  
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const parcelsToInsert = Array.isArray(body) ? body : [body];

  const { data, error } = await supabase
    .from('parcels')
    .insert(parcelsToInsert.map((parcel: any) => ({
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
    })))
    .select();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
