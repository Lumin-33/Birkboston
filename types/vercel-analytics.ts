// types/vercel-analytics.ts
// Type definitions for Vercel Web Analytics integration

/**
 * Vercel Web Analytics Event Structure
 * Sent via Drain webhook to /api/vercel/drain
 * @see https://vercel.com/docs/observability/web-analytics
 */
export interface VercelAnalyticsEvent {
  /** Schema version (e.g., "vercel.analytics.v1") */
  schema: string;
  
  /** Event type: pageview or custom event */
  eventType: 'pageview' | 'event';
  
  /** Custom event name (for eventType === 'event') */
  eventName?: string;
  
  /** Custom event data */
  eventData?: Record<string, any>;
  
  /** Unix timestamp in milliseconds */
  timestamp: number;
  
  /** Vercel Project ID (prj_xxx) */
  projectId: string;
  
  /** Vercel Team/Owner ID (team_xxx) */
  ownerId: string;
  
  /** Unique session identifier */
  sessionId: string;
  
  /** Unique device identifier */
  deviceId: string;
  
  /** Site origin (e.g., "https://example.com") */
  origin: string;
  
  /** Page path (e.g., "/products") */
  path: string;
  
  // Optional metadata
  userAgent?: string;
  osName?: string;
  osVersion?: string;
  clientName?: string;
  clientVersion?: string;
  deviceType?: string;
  country?: string;
  city?: string;
  
  /** Allow additional fields */
  [key: string]: any;
}

/**
 * Aggregated daily stats (vercel_analytics table)
 */
export interface VercelDailyStats {
  project_id: string;
  date: string; // YYYY-MM-DD
  pageviews: number;
  owner_id: string;
  created_at: string;
  updated_at: string;
}

/**
 * Raw analytics event (vercel_analytics_events table)
 * Structure minimale alignée avec le schéma SQL actuel
 */
export interface VercelRawEvent {
  id: number;
  project_id: string;
  owner_id: string | null;
  event_type: 'pageview' | 'event';
  path: string | null;
  session_id: string | null;
  device_id: string | null;
  country: string | null;
  city: string | null;
  ts: string; // ISO 8601 timestamp (timestamptz)
}

/**
 * Response from /api/vercel/analytics
 */
export interface AnalyticsResponse {
  /** Daily visit counts */
  visits: Array<{
    date: string;
    count: number;
  }>;
  
  /** Total visits in the period */
  totalVisits: number;
  
  /** Number of unique sessions in last 5 minutes */
  onlineUsers: number;
  
  /** Response timestamp */
  timestamp: string;
  
  /** Data source identifier */
  source: 'vercel-drain';
  
  /** Date range queried */
  range: {
    from: string;
    to: string;
  };
  
  /** Optional error message */
  error?: string;
  
  /** Optional info message */
  message?: string;
}

/**
 * Props for VercelStats component
 */
export interface VercelStatsProps {
  /** Vercel Project ID (required for fetching analytics) */
  projectId?: string;
}

/**
 * Internal state for VercelStats component
 */
export interface VercelStatsState {
  totalVisits: number;
  onlineUsers: number;
  averagePerDay: number;
  peakDay: {
    date: string;
    count: number;
  } | null;
  loading: boolean;
  error: string | null;
}
