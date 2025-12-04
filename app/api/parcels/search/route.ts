import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');

    if (!query || query.length < 2) {
      return NextResponse.json([]);
    }

    const { data, error } = await supabase.rpc('search_parcels', {
      search_query: query,
    });

    if (error) {
      console.error('Search error:', error);
      
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('parcels')
        .select('*')
        .or(`plot_number.ilike.%${query}%,owner_name.ilike.%${query}%,zone_type.ilike.%${query}%`)
        .limit(20);

      if (fallbackError) {
        return NextResponse.json({ error: fallbackError.message }, { status: 500 });
      }

      return NextResponse.json(fallbackData || []);
    }

    return NextResponse.json(data || []);
  } catch (error) {
    console.error('Search request error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
