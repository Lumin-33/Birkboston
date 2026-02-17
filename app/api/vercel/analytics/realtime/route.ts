// app/api/vercel/analytics/realtime/route.ts
// Endpoint for realtime analytics chart (uses visits_per_minute RPC)

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(req: NextRequest) {
  const projectId = req.nextUrl.searchParams.get('projectId');
  const minutesParam = req.nextUrl.searchParams.get('minutes');
  const minutes = minutesParam ? parseInt(minutesParam, 10) : 60;

  if (!projectId) {
    return NextResponse.json(
      { error: 'Missing projectId parameter' },
      { status: 400 }
    );
  }

  if (isNaN(minutes) || minutes < 1 || minutes > 1440) {
    return NextResponse.json(
      { error: 'Invalid minutes parameter (must be 1-1440)' },
      { status: 400 }
    );
  }

  try {
    // Call RPC function visits_per_minute()
    const { data: visits, error: rpcError } = await supabase.rpc(
      'visits_per_minute',
      {
        p_project_id: projectId,
        p_minutes: minutes,
      }
    );

    if (rpcError) {
      console.error('❌ RPC visits_per_minute error:', rpcError);
      return NextResponse.json(
        {
          error: `Database error: ${rpcError.message}`,
          visits: [],
        },
        { status: 200 }
      );
    }

    if (!visits || visits.length === 0) {
      return NextResponse.json({
        visits: [],
        message: 'No realtime data available',
        timestamp: new Date().toISOString(),
      });
    }

    console.log(
      `✅ Realtime data: ${visits.length} minutes, ${visits.reduce((sum: number, v: any) => sum + Number(v.pageviews), 0)} total views`
    );

    return NextResponse.json({
      visits: visits.map((v: any) => ({
        bucket: v.bucket,
        pageviews: Number(v.pageviews),
      })),
      timestamp: new Date().toISOString(),
      minutes,
    });
  } catch (error: any) {
    console.error('❌ Realtime analytics error:', error);
    return NextResponse.json(
      {
        error: error?.message || 'Internal server error',
        visits: [],
      },
      { status: 500 }
    );
  }
}
