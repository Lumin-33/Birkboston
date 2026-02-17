//lib/tracking/types.ts
import { User } from '@supabase/supabase-js';

export type TrackingEvent = {
  eventType: string;
  timestamp: number;
  payload: Record<string, any>;
  userId?: string;
  sessionId: string;
  url: string;
  referrer?: string;
};

export type TrackingContextType = {
  trackEvent: (eventType: string, payload?: Record<string, any>) => void;
  isTracking: boolean;
};