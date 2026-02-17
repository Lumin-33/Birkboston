// app/api/vercel/analytics/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const VERCEL_TOKEN = process.env.VERCEL_TOKEN;
const VERCEL_TEAM_ID = process.env.VERCEL_TEAM_ID;

export async function GET(req: NextRequest) {
  const projectId = req.nextUrl.searchParams.get("projectId");
  const fromParam = req.nextUrl.searchParams.get("from"); // YYYY-MM-DD
  const toParam = req.nextUrl.searchParams.get("to");     // YYYY-MM-DD

  if (!projectId) {
    return NextResponse.json(
      { error: "Missing projectId parameter" },
      { status: 400 }
    );
  }

  try {
    // Calculer la plage de dates demandée (par défaut: 30 jours)
    const today = new Date();
    const defaultStart = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    const startStr = (fromParam && fromParam.trim()) ? fromParam : defaultStart.toISOString().split('T')[0];
    const endStr = (toParam && toParam.trim()) ? toParam : today.toISOString().split('T')[0];

    // NOTE: L'API Vercel Web Analytics n'est PAS publiquement documentée
    // Les endpoints /api/web/insights/* retournent 404 même avec un token valide
    // Solution: Utiliser uniquement le Drain Vercel qui collecte les données en temps réel
    console.log(`📊 Fetching analytics from Vercel Drain (Supabase) [${startStr} → ${endStr}]...`);

    // ✅ IMPORTANT: Supabase limite par défaut à 1000 lignes, on doit spécifier une limite plus élevée
    // Fetch ALL events in date range (ce sont les VRAIES pageviews)
    const { data: allEvents, error: dbError } = await supabase
      .from('vercel_analytics_events')
      .select('ts, path, country, session_id, city, device_id, event_type')
      .eq('project_id', projectId)
      .gte('ts', new Date(startStr + 'T00:00:00Z').toISOString())
      .lte('ts', new Date(endStr + 'T23:59:59Z').toISOString())
      .order('ts', { ascending: false })
      .limit(500000); // ✅ Limite élevée pour ne pas tronquer les analytics (100k événements)

    if (dbError) {
      console.error("❌ Supabase analytics error:", dbError, { projectId });
      return NextResponse.json(
        { 
          error: `Database error: ${dbError.message}`,
          visits: [], 
          onlineUsers: 0, 
          totalVisits: 0,
          recentEvents: [],
          topPaths: [],
          topCountries: [],
          uniqueSessions: 0
        },
        { status: 200 }
      );
    }

    const events = allEvents || [];

    console.log(`🔍 Total events fetched: ${events.length}, Date range: [${startStr} → ${endStr}]`);

    // Calculer les visites par jour depuis les événements réels
    const visitsByDate: Record<string, number> = {};
    events.forEach((event: any) => {
      const date = event.ts.split('T')[0]; // YYYY-MM-DD
      visitsByDate[date] = (visitsByDate[date] || 0) + 1;
    });

    const formattedVisits = Object.entries(visitsByDate)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Get recent events (last 100 for realtime display)
    const recentEvents = events.slice(0, 100);

    // Calculate top paths (dernières 24h)
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const recentPathEvents = events.filter((e: any) => e.ts >= last24h);

    const pathCounts = recentPathEvents.reduce((acc: Record<string, number>, event: any) => {
      acc[event.path] = (acc[event.path] || 0) + 1;
      return acc;
    }, {});

    const countryCounts = events.reduce((acc: Record<string, number>, event: any) => {
      if (event.country) acc[event.country] = (acc[event.country] || 0) + 1;
      return acc;
    }, {});

    const formattedTopPaths = Object.entries(pathCounts)
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const formattedTopCountries = Object.entries(countryCounts)
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Calculate online users (last 5 minutes) using RPC function
    let onlineUsers = 0;
    const onlineWindow = 5; // 5 minutes for realtime check
    console.log(`🔍 Calling online_sessions RPC for project: ${projectId} (${onlineWindow} min window)`);
    
    try {
      const { data: onlineData, error: onlineError } = await supabase
        .rpc('online_sessions', {
          p_project_id: projectId,
          p_minutes: onlineWindow,
        });

      console.log('📊 RPC Response:', { data: onlineData, error: onlineError });

      if (onlineError) {
        console.error("❌ Failed to fetch online users:", onlineError);
      } else {
        onlineUsers = onlineData || 0;
        console.log(`✅ Online sessions (5 min): ${onlineUsers}`);
      }
    } catch (onlineErr: any) {
      console.error("❌ Online users calculation exception:", onlineErr?.message || onlineErr);
    }

    // Calculate unique sessions from ALL events (not just recent)
    const uniqueSessions = new Set(events.map((e: any) => e.session_id)).size;
    const totalVisits = events.length; // TOUS les événements sont des pageviews

    // Calculate bounce rate: (sessions with 1 page / total sessions) * 100
    const sessionPageCounts: Record<string, number> = {};
    events.forEach((event: any) => {
      if (event.session_id) {
        sessionPageCounts[event.session_id] = (sessionPageCounts[event.session_id] || 0) + 1;
      }
    });
    
    const bouncedSessions = Object.values(sessionPageCounts).filter(count => count === 1).length;
    const bounceRate = uniqueSessions > 0 ? (bouncedSessions / uniqueSessions) * 100 : 0;

    if (events.length === 0) {
      console.warn("⚠️ No analytics events in Supabase for project:", projectId);
      return NextResponse.json(
        {
          visits: [], 
          onlineUsers,
          totalVisits: 0,
          recentEvents: [],
          topPaths: [],
          topCountries: [],
          uniqueSessions: 0,
          bounceRate: 0,
          message: "No data received yet from Vercel Drain. Please ensure Web Analytics is enabled.",
          timestamp: new Date().toISOString(),
        },
        { status: 200 }
      );
    }

    console.log(`✅ Analytics retrieved: ${formattedVisits.length} days, ${totalVisits} pageviews, ${onlineUsers} online, ${uniqueSessions} sessions, ${bounceRate.toFixed(1)}% bounce [${startStr} → ${endStr}]`);

    return NextResponse.json({
      visits: formattedVisits,
      totalVisits,
      onlineUsers,
      uniqueSessions,
      bounceRate,
      recentEvents: recentEvents.map((e: any) => ({
        timestamp: e.ts,
        path: e.path,
        country: e.country,
      })),
      topPaths: formattedTopPaths,
      topCountries: formattedTopCountries,
      timestamp: new Date().toISOString(),
      source: 'vercel-drain-realtime',
      range: { from: startStr, to: endStr },
    });
  } catch (error: any) {
    console.error("Analytics fetch error:", error);
    return NextResponse.json(
      { 
        error: error?.message || "Internal server error", 
        visits: [], 
        onlineUsers: 0, 
        totalVisits: 0,
        recentEvents: [],
        topPaths: [],
        topCountries: [],
        uniqueSessions: 0,
        bounceRate: 0
      },
      { status: 200 }
    );
  }
}
