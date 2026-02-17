//lib/tracking/tracking-provider.tsx
"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { usePathname, useSearchParams } from 'next/navigation';
import { TrackingContextType, TrackingEvent } from './types';

const TrackingContext = createContext<TrackingContextType>({
  trackEvent: () => {},
  isTracking: false,
});

export function useTracking() {
  return useContext(TrackingContext);
}

// ✅ Voici la bonne signature de type
export function TrackingProvider({ children }: { children: ReactNode }) {
  const [sessionId] = useState(() => uuidv4());
  const [isTracking, setIsTracking] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    try {
      const consent = typeof window !== 'undefined' ? localStorage.getItem('tracking-consent') : null;
      setIsTracking(consent === 'true');
    } catch {
      setIsTracking(false);
    }
  }, []);

  useEffect(() => {
    if (isTracking) {
      fireFacebookEvent('PageView');
      trackEvent('page_view');
    }
  }, [pathname, searchParams]);

  const fireFacebookEvent = (fbEventName: string, fbPayload: Record<string, any> = {}) => {
    if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
      window.fbq('track', fbEventName, fbPayload);
    }
  };

  const trackEvent = async (eventType: string, payload: Record<string, any> = {}) => {
    if (!isTracking) return;

    const fbMapping: Record<string, string> = {
      page_view: 'PageView',
      view_content: 'ViewContent',
      add_to_cart: 'AddToCart',
      purchase: 'Purchase',
      subscribe: 'Subscribe',
    };

    const fbName = fbMapping[eventType];

    let testCode: string | null = null;
    try {
      testCode = typeof window !== 'undefined' ? localStorage.getItem('fb-test-event-code') : null;
    } catch {
      testCode = null;
    }
    const fbPayload = {
      ...payload,
      ...(testCode ? { test_event_code: testCode } : {}),
    };

    if (fbName) {
      fireFacebookEvent(fbName, fbPayload);
    }

    const event: TrackingEvent = {
      eventType,
      timestamp: Date.now(),
      payload,
      sessionId,
      url: typeof window !== 'undefined' ? window.location.href : '',
      referrer: typeof document !== 'undefined' ? document.referrer : '',
    };

    try {
      await fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
      });
    } catch (error) {
      console.error('Erreur tracking Supabase:', error);
    }
  };

  return (
    <TrackingContext.Provider value={{ trackEvent, isTracking }}>
      {children}
    </TrackingContext.Provider>
  );
}
