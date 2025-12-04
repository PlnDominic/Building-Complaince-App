import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createClient();
  
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  // Expect body to be an array of building objects, or a single object
  const buildingsToInsert = Array.isArray(body) ? body : [body];

  const { data, error } = await supabase
    .from('buildings')
    .insert(buildingsToInsert.map((building: any) => ({
      project_id: building.project_id,
      footprint: building.footprint,
      height_m: building.height_m,
      floors: building.floors,
      use_type: building.use_type || 'residential',
      floor_area_m2: building.floor_area_m2,
      parking_spaces: building.parking_spaces || 0,
    })))
    .select();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
