import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { to, subject, message } = await request.json();

    if (!to || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    console.log(`Email notification to ${to}: ${subject} - ${message}`);

    return NextResponse.json({ success: true, message: 'Email notification queued' });
  } catch (error) {
    console.error('Email notification error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
