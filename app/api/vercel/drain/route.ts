// app/api/vercel/drain/route.ts
// Receives analytics events from Vercel Web Analytics Drain
// Setup: Vercel Dashboard > Team Settings > Drains > Add Drain (Web Analytics)

import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Health check for ngrok test (returns 200 OK without requiring signature)
export async function GET() {
  return NextResponse.json({ ok: true, message: 'Vercel Drain endpoint ready' }, { status: 200 });
}

export async function HEAD() {
  return new NextResponse(null, { status: 200 });
}

export async function POST(request: NextRequest) {
  try {
    const signatureSecret = process.env.DRAIN_SIGNATURE_SECRET;
    const headerSignature = request.headers.get('x-vercel-signature');

    // Validate signature secret configuration
    if (!signatureSecret) {
      console.error('❌ DRAIN_SIGNATURE_SECRET not configured');
      return NextResponse.json(
        { error: 'Server misconfigured: missing signature secret' },
        { status: 500 }
      );
    }

    // Validate signature header presence
    if (!headerSignature) {
      console.warn('❌ Missing x-vercel-signature header');
      return NextResponse.json({ error: 'Missing signature' }, { status: 403 });
    }

    // Get raw body for signature verification
    const rawBody = await request.text();

    // Verify signature using constant-time comparison (HMAC SHA1)
    const bodySignature = crypto
      .createHmac('sha1', signatureSecret)
      .update(rawBody)
      .digest('hex');

    if (
      headerSignature.length !== bodySignature.length ||
      !crypto.timingSafeEqual(
        Buffer.from(headerSignature),
        Buffer.from(bodySignature)
      )
    ) {
      console.warn('❌ Invalid drain signature', {
        expected: bodySignature.substring(0, 8) + '...',
        received: headerSignature?.substring(0, 8) + '...',
      });
      return NextResponse.json({ error: 'Invalid signature' }, { status: 403 });
    }

    // Parse payload with error handling
    let events: VercelAnalyticsEvent[];
    try {
      events = JSON.parse(rawBody) as VercelAnalyticsEvent[];
    } catch (parseError) {
      console.error('❌ Failed to parse JSON payload:', parseError);
      return NextResponse.json(
        { error: 'Invalid JSON payload' },
        { status: 400 }
      );
    }

    if (!Array.isArray(events)) {
      return NextResponse.json(
        { error: 'Payload must be an array of events' },
        { status: 400 }
      );
    }

    console.log(`✅ [DRAIN] Received ${events.length} analytics events`);

    // Filter out invalid events (missing critical fields)
    const validEvents = events.filter(
      (e) => e.projectId && e.timestamp && e.eventType
    );

    if (validEvents.length < events.length) {
      console.warn(
        `⚠️ Filtered out ${events.length - validEvents.length} invalid events`
      );
    }

    // Process events
    const pageviews = validEvents.filter((e) => e.eventType === 'pageview');
    const customEvents = validEvents.filter((e) => e.eventType === 'event');

    // 1. Insert raw pageview events for realtime analytics (new table)
    if (pageviews.length > 0) {
      const eventsToInsert = pageviews.map((event) => ({
        project_id: event.projectId,
        owner_id: event.ownerId || null,
        event_type: event.eventType,
        path: event.path || null,
        session_id: event.sessionId || null,
        device_id: event.deviceId || null,
        country: event.country || null,
        city: event.city || null,
        ts: new Date(event.timestamp).toISOString(), // UTC timestamp
      }));

      const { error: eventsError } = await supabase
        .from('vercel_analytics_events')
        .insert(eventsToInsert);

      if (eventsError) {
        // Log error but don't fail (might be duplicate constraint violation)
        console.error('❌ [DRAIN] Failed to insert raw events:', eventsError);
      } else {
        console.log(
          `✅ [DRAIN] Stored ${eventsToInsert.length} raw pageview events`
        );
      }
    }

    // 2. Group pageviews by date and project for daily aggregation (existing logic)
    const statsByDate: Record<string, any> = {};
    for (const event of pageviews) {
      const date = new Date(event.timestamp).toISOString().split('T')[0];
      const key = `${event.projectId}:${date}`;

      if (!statsByDate[key]) {
        statsByDate[key] = {
          projectId: event.projectId,
          date,
          count: 0,
          ownerId: event.ownerId,
        };
      }
      statsByDate[key].count++;
    }

    // 3. Upsert daily aggregated stats (existing table)
    const statsToInsert = Object.values(statsByDate).map((stat: any) => ({
      project_id: stat.projectId,
      date: stat.date,
      pageviews: stat.count,
      owner_id: stat.ownerId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));

    if (statsToInsert.length > 0) {
      // Insert directly (upsert with on conflict)
      const { error: insertError } = await supabase
        .from('vercel_analytics')
        .upsert(statsToInsert, {
          onConflict: 'project_id,date',
        });

      if (insertError) {
        console.error('❌ [DRAIN] Failed to insert stats:', insertError);
      } else {
        console.log(`✅ [DRAIN] Stored ${statsToInsert.length} pageview stats`);
      }
    }

    // Log custom events for debugging
    if (customEvents.length > 0) {
      console.log(`ℹ️ [DRAIN] Received ${customEvents.length} custom events`);
      customEvents.forEach((event) => {
        console.log(`  - ${event.eventName}: ${event.path}`);
      });
    }

    return NextResponse.json({ success: true, processed: events.length });
  } catch (error: any) {
    console.error('❌ [DRAIN] Error processing analytics:', error);
    return NextResponse.json(
      { error: error?.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * Vercel Web Analytics Event Structure
 * https://vercel.com/docs/observability/web-analytics
 */
interface VercelAnalyticsEvent {
  schema: string; // e.g., "vercel.analytics.v1"
  eventType: 'pageview' | 'event';
  eventName?: string; // Custom event name
  eventData?: Record<string, any>;
  timestamp: number; // Unix timestamp (ms)
  projectId: string;
  ownerId: string;
  sessionId: string;
  deviceId: string;
  origin: string;
  path: string;
  // Additional metadata
  userAgent?: string;
  osName?: string;
  osVersion?: string;
  clientName?: string;
  clientVersion?: string;
  deviceType?: string;
  country?: string;
  city?: string;
  [key: string]: any;
}
