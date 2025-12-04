import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { runComplianceChecks } from '@/lib/utils/compliance';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ project_id: string }> }
) {
  const supabase = await createClient();
  
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { project_id } = await params;
  
  try {
    const results = await runComplianceChecks(supabase, project_id);
    
    return NextResponse.json({
      success: true,
      results,
      total_checks: results.length,
      passed: results.filter((r) => r.status === 'pass').length,
      failed: results.filter((r) => r.status === 'fail').length,
      warnings: results.filter((r) => r.status === 'warning').length,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
