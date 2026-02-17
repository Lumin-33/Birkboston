import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export const runtime = 'nodejs';

// yyyymmddHHMMSS en UTC
function transDateUTC(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    d.getUTCFullYear().toString() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds())
  );
}

// ID transaction 6 chiffres
function genTransId(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function hmacSha256Base64(payload: string, key: string): string {
  return crypto.createHmac('sha256', key).update(payload, 'utf8').digest('base64');
}

export async function POST(req: NextRequest) {
  try {
    const { orderId, orderTrackingId, amount, customer } = await req.json().catch(() => ({}));

    if (!orderId || customer?.email == null || amount == null) {
      return NextResponse.json({ error: 'Paramètres manquants' }, { status: 400 });
    }

    const siteId  = process.env.VADS_SITE_ID;
    const ctxMode = (process.env.VADS_CTX_MODE || 'TEST').toUpperCase();
    const secret  = process.env.VADS_CERTIF || process.env.SOGE_HMAC_TEST || process.env.SOGE_HMAC_PROD;

    if (!siteId || !secret) {
      return NextResponse.json({ error: 'Config manquante (VADS_SITE_ID / VADS_CERTIF)' }, { status: 500 });
    }

    const amountCents = Math.round(Number(amount) * 100);

    const locale = customer?.locale || 'fr';
    const domain = (customer?.shopDomain || process.env.NEXT_PUBLIC_SITE_DOMAIN || 'localhost:3001')
      .replace(/^https?:\/\//, '');

    const vads: Record<string, string> = {
      vads_action_mode: 'INTERACTIVE',
      vads_amount: String(amountCents),
      vads_ctx_mode: ctxMode,
      vads_currency: '978',
      vads_cust_address: customer?.address || '',
      vads_cust_city: customer?.city || '',
      vads_cust_country: (customer?.country || 'FR').toUpperCase(),
      vads_cust_email: customer?.email,
      vads_cust_first_name: customer?.firstName || '',
      vads_cust_last_name: customer?.lastName || '',
      vads_cust_phone: customer?.phone || '',
      vads_cust_zip: customer?.postalCode || customer?.zip || '',
      vads_order_id: orderId,
      vads_page_action: 'PAYMENT',
      vads_payment_cards: 'APPLE_PAY;VISA;MASTERCARD',
      vads_payment_config: 'SINGLE',
      vads_return_mode: 'GET',
      vads_site_id: siteId,
      vads_trans_date: transDateUTC(),
      vads_trans_id: genTransId(),
      vads_url_success: `https://${domain}/${locale}/merci?order=${encodeURIComponent(orderTrackingId || orderId)}`,
      vads_url_refused: `https://${domain}/${locale}/cart?order=${encodeURIComponent(orderId)}&refused=1`,
      vads_version: 'V2',
    };

    // Signature V2 : concat des valeurs vads_* triées + '+' + secret, puis HMAC-SHA256 avec ce secret
    const base =
      Object.keys(vads)
        .filter((k) => k.startsWith('vads_'))
        .sort()
        .map((k) => (vads[k] ?? '').toString().replace(/\r?\n|\r/g, '').replace(/"/g, ''))
        .join('+') + '+' + secret;

    const signature = hmacSha256Base64(base, secret);

    return NextResponse.json({ formData: { ...vads, signature } }, { status: 200 });
  } catch (e) {
    console.error('❌ /api/sogecommerce/create error', e);
    return NextResponse.json({ error: 'create failed' }, { status: 500 });
  }
}
