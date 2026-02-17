// lib/analytics/realtime-helpers.ts
// Helper functions for realtime analytics using Supabase RPC functions

import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

/**
 * Get online users count (unique sessions in last N minutes)
 * Uses RPC: online_sessions(project_id, minutes)
 */
export async function getOnlineUsers(
  projectId: string,
  minutes: number = 5
): Promise<number> {
  try {
    const { data, error } = await supabase.rpc('online_sessions', {
      p_project_id: projectId,
      p_minutes: minutes,
    });

    if (error) {
      console.error('Error fetching online users:', error);
      return 0;
    }

    return data || 0;
  } catch (err) {
    console.error('Exception in getOnlineUsers:', err);
    return 0;
  }
}

/**
 * Get pageviews per minute for realtime charts
 * Uses RPC: visits_per_minute(project_id, minutes)
 * 
 * @returns Array of { bucket: timestamp, pageviews: count }
 * 
 * @example
 * const data = await getVisitsPerMinute('prj_xxx', 60);
 * // [
 * //   { bucket: '2026-01-16T10:00:00Z', pageviews: 12 },
 * //   { bucket: '2026-01-16T10:01:00Z', pageviews: 8 },
 * //   ...
 * // ]
 */
export async function getVisitsPerMinute(
  projectId: string,
  minutes: number = 60
): Promise<Array<{ bucket: string; pageviews: number }>> {
  try {
    const { data, error } = await supabase.rpc('visits_per_minute', {
      p_project_id: projectId,
      p_minutes: minutes,
    });

    if (error) {
      console.error('Error fetching visits per minute:', error);
      return [];
    }

    return (data || []).map((row: any) => ({
      bucket: row.bucket,
      pageviews: Number(row.pageviews),
    }));
  } catch (err) {
    console.error('Exception in getVisitsPerMinute:', err);
    return [];
  }
}

/**
 * Get top pages by views in the last N minutes
 * Custom query on vercel_analytics_events table
 */
export async function getTopPages(
  projectId: string,
  minutes: number = 60,
  limit: number = 10
): Promise<Array<{ path: string; views: number }>> {
  try {
    // Using the index: vercel_analytics_events_project_path_ts_idx
    const since = new Date(Date.now() - minutes * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from('vercel_analytics_events')
      .select('path')
      .eq('project_id', projectId)
      .eq('event_type', 'pageview')
      .gte('ts', since)
      .not('path', 'is', null);

    if (error) {
      console.error('Error fetching top pages:', error);
      return [];
    }

    if (!data || data.length === 0) {
      return [];
    }

    // Count occurrences
    const pathCounts = data.reduce((acc: Record<string, number>, row) => {
      const path = row.path;
      acc[path] = (acc[path] || 0) + 1;
      return acc;
    }, {});

    // Sort and limit
    return Object.entries(pathCounts)
      .map(([path, views]) => ({ path, views }))
      .sort((a, b) => b.views - a.views)
      .slice(0, limit);
  } catch (err) {
    console.error('Exception in getTopPages:', err);
    return [];
  }
}

/**
 * Get visitor countries in the last N minutes
 */
export async function getVisitorCountries(
  projectId: string,
  minutes: number = 60
): Promise<Array<{ country: string; sessions: number }>> {
  try {
    const since = new Date(Date.now() - minutes * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from('vercel_analytics_events')
      .select('country, session_id')
      .eq('project_id', projectId)
      .gte('ts', since)
      .not('country', 'is', null);

    if (error) {
      console.error('Error fetching visitor countries:', error);
      return [];
    }

    if (!data || data.length === 0) {
      return [];
    }

    // Count unique sessions per country
    const countrySessions = data.reduce((acc: Record<string, Set<string>>, row) => {
      const country = row.country;
      if (!acc[country]) {
        acc[country] = new Set();
      }
      if (row.session_id) {
        acc[country].add(row.session_id);
      }
      return acc;
    }, {});

    return Object.entries(countrySessions)
      .map(([country, sessions]) => ({
        country,
        sessions: sessions.size,
      }))
      .sort((a, b) => b.sessions - a.sessions);
  } catch (err) {
    console.error('Exception in getVisitorCountries:', err);
    return [];
  }
}
