// app/api/vercel/analytics/events/route.ts
// Endpoint to fetch raw analytics events with date filtering

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(req: NextRequest) {
  const projectId = req.nextUrl.searchParams.get('projectId');
  const fromParam = req.nextUrl.searchParams.get('from'); // YYYY-MM-DD or ISO timestamp
  const toParam = req.nextUrl.searchParams.get('to'); // YYYY-MM-DD or ISO timestamp
  const limitParam = req.nextUrl.searchParams.get('limit');
  const eventType = req.nextUrl.searchParams.get('eventType'); // 'pageview' | 'event'
  const path = req.nextUrl.searchParams.get('path');

  if (!projectId) {
    return NextResponse.json(
      { error: 'Missing projectId parameter' },
      { status: 400 }
    );
  }

  try {
    // Calculate date range (default: last 24 hours)
    const now = new Date();
    const defaultStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    const startTime = fromParam 
      ? (fromParam.includes('T') ? fromParam : `${fromParam}T00:00:00Z`)
      : defaultStart.toISOString();
    
    const endTime = toParam 
      ? (toParam.includes('T') ? toParam : `${toParam}T23:59:59Z`)
      : now.toISOString();

    // ✅ Augmenter la limite par défaut à 100k pour ne pas tronquer les analytics
    const limit = limitParam ? parseInt(limitParam, 10) : 100000;

    console.log(`📊 Fetching raw events from vercel_analytics_events [${startTime} → ${endTime}] (limit: ${limit})`);

    // Build query
    let query = supabase
      .from('vercel_analytics_events')
      .select('*')
      .eq('project_id', projectId)
      .gte('ts', startTime)
      .lte('ts', endTime)
      .order('ts', { ascending: false })
      .limit(limit);

    // Add optional filters
    if (eventType) {
      query = query.eq('event_type', eventType);
    }
    if (path) {
      query = query.eq('path', path);
    }

    const { data: events, error: dbError } = await query;

    if (dbError) {
      console.error('❌ Supabase events error:', dbError);
      return NextResponse.json(
        {
          error: `Database error: ${dbError.message}`,
          events: [],
          total: 0,
        },
        { status: 200 }
      );
    }

    if (!events || events.length === 0) {
      console.warn('⚠️ No events found for project:', projectId);
      return NextResponse.json({
        events: [],
        total: 0,
        message: 'No events found in the specified time range',
        timestamp: new Date().toISOString(),
        range: { from: startTime, to: endTime },
      });
    }

    // Calculate stats
    const uniqueSessions = new Set(
      events.filter((e) => e.session_id).map((e) => e.session_id)
    ).size;

    const uniquePaths = new Set(
      events.filter((e) => e.path).map((e) => e.path)
    ).size;

    const countries = events.reduce((acc: Record<string, number>, e) => {
      if (e.country) {
        acc[e.country] = (acc[e.country] || 0) + 1;
      }
      return acc;
    }, {});

    console.log(
      `✅ Retrieved ${events.length} events, ${uniqueSessions} sessions, ${uniquePaths} unique paths [${startTime} → ${endTime}]`
    );

    return NextResponse.json({
      events,
      total: events.length,
      stats: {
        uniqueSessions,
        uniquePaths,
        countries: Object.entries(countries)
          .map(([country, count]) => ({ country, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10),
      },
      timestamp: new Date().toISOString(),
      range: { from: startTime, to: endTime },
    });
  } catch (error: any) {
    console.error('❌ Events fetch error:', error);
    return NextResponse.json(
      {
        error: error?.message || 'Internal server error',
        events: [],
        total: 0,
      },
      { status: 500 }
    );
  }
}
