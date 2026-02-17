import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const orderId = (body?.orderId ?? '').toString().trim();
    const brand = (body?.brand ?? 'tm').toString().trim();
    const locale = (body?.locale ?? '').toString().trim();
  const email = (body?.email ?? '').toString().trim();
  const explicitForce = String(body?.force || '').trim();

    if (!orderId && !email) {
      return NextResponse.json({ ok: false, error: 'Missing orderId or email' }, { status: 400 });
    }

    // Build base URL from current request (supports local, preview, prod)
    const origin = req.headers.get('origin') || '';
    const host = req.headers.get('host') || '';
    const xfProto = req.headers.get('x-forwarded-proto') || '';
    const proto = xfProto || (origin.startsWith('https') ? 'https' : 'http');
    const baseUrl = origin || `${proto}://${host}`;

    const url = new URL('/api/remind-abandoned', baseUrl);
    url.searchParams.set('brand', brand || 'tm');
    if (locale) url.searchParams.set('locale', locale);
    if (orderId) {
      url.searchParams.set('immediate', '1');
      url.searchParams.set('order', orderId);
      if (email) url.searchParams.set('email', email);
    } else {
      // Fallback: force by email only when orderId is missing
      url.searchParams.set('force', explicitForce || '1');
      if (email) url.searchParams.set('email', email);
    }

    console.log('[RemindTrigger] POST', {
  orderId,
      brand,
      locale,
      baseUrl,
      url: url.toString(),
      hasEmail: Boolean(email),
      ts: new Date().toISOString(),
    });

    const headers: Record<string, string> = {};
    const sendSecret = (process.env.SEND_EMAIL_SECRET || '').trim();
    const cronSecret = (process.env.CRON_SECRET || '').trim();
    if (sendSecret) headers['x-send-email-secret'] = sendSecret;
    else if (cronSecret) headers['x-cron-secret'] = cronSecret;
    else {
      return NextResponse.json({ ok: false, error: 'Server not configured: missing SEND_EMAIL_SECRET/CRON_SECRET' }, { status: 500 });
    }

    const resp = await fetch(url.toString(), {
      method: 'GET',
      headers,
      cache: 'no-store',
    });
    console.log('[RemindTrigger] forwarded', { status: resp.status, ok: resp.ok });
    const text = await resp.text();
    let data: any;
    try { data = JSON.parse(text); } catch { data = { raw: text }; }
    return NextResponse.json({ ok: resp.ok, status: resp.status, data });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || String(e) }, { status: 500 });
  }
}
