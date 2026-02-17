"use client";

import { useCallback } from 'react';
import { useTracking } from '@/lib/tracking/tracking-provider';

export function useTrackingEvent() {
  const { trackEvent } = useTracking();

  const track = useCallback((eventType: string, payload?: Record<string, any>) => {
    trackEvent(eventType, payload);
  }, [trackEvent]);

  return track;
}