// app/actions/stripe.ts
'use server';

import { headers } from 'next/headers';
import { stripe } from '@/lib/stripe';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/supabase.types';

export type CreateEmbeddedSessionInput = {
  priceId?: string | null;
  orderId?: string | null; // Identifiant de lead côté serveur (order_id OU lead_human_order_id)
  currency?: string;
  customerEmail?: string | null;
  locale?: string;
  metadata?: Record<string, unknown>;
};

/* --------------------------- UTILITAIRES --------------------------- */
function sanitizeMetadata(meta: any) {
  const out: Record<string, string> = {};
  if (meta && typeof meta === 'object') {
    for (const [k, v] of Object.entries(meta)) {
      out[String(k)] = typeof v === 'string' ? v : JSON.stringify(v);
    }
  }
  return out;
}

function safeArray(v: any): any[] {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string') {
    try {
      const j = JSON.parse(v);
      return Array.isArray(j) ? j : [];
    } catch {
      return [];
    }
  }
  return [];
}

/* ---------------------- APPEL VERS API CENTRALE -------------------- */
export async function fetchStripeClientSecret(input: CreateEmbeddedSessionInput) {
  const h = await headers();
  const proto = h.get('x-forwarded-proto') ?? 'http';
  let host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000'; // ⚠️ Default à localhost:3000, pas 3001
  const centralUrl = process.env.GOARENAPASS_API_URL || 'http://localhost:3001';

  // 🔧 Force localhost:3000 en dev si on détecte qu'on est sur localhost
  if (host.includes('localhost') || host === 'localhost:3001') {
    host = 'localhost:3000';
    console.log('[STRIPE][SA] 🔧 Forcing shop host to localhost:3000 (detected API central)');
  }

  const origin = `${proto}://${host}`;
  const cookieStr = h.get('cookie') ?? '';

  // DEBUG
  console.log('[STRIPE][SA] ═══════════════════════════════════════');
  console.log('[STRIPE][SA] ▶ STARTING fetchStripeClientSecret');
  console.log('[STRIPE][SA] ═══════════════════════════════════════');
  console.log('[STRIPE][SA] Input:', {
    priceId: input.priceId,
    orderId: input.orderId,
    currency: input.currency,
    locale: input.locale,
    customerEmail: input.customerEmail,
    origin,
  });

  // Vérifier l'environnement
  console.log('[STRIPE][SA] 🔍 Environment check:', {
    GOARENAPASS_API_URL: centralUrl,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ? '✅ Set' : '❌ Missing',
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ? '✅ Set' : '❌ Missing',
    GOARENAPASS_API_KEY: process.env.GOARENAPASS_API_KEY ? '✅ Set' : '❌ Missing',
  });

  // ⬇️ Crédit depuis cookie (centimes)
  const m = cookieStr.match(/(?:^|;\s*)tm_credit_amount_cents=([^;]+)/i);
  const creditCents = m ? parseInt(decodeURIComponent(m[1]), 10) : NaN;
  const hasCredit = Number.isFinite(creditCents);

  const currency = (input.currency || 'eur').toLowerCase();
  const locale = (input.locale || 'fr').split('-')[0];
  const returnUrl = `${origin}/${locale}/freshmode/checkout/stripe/return?session_id={CHECKOUT_SESSION_ID}${input.orderId ? `&order=${input.orderId}` : ''}`;

  console.log('[STRIPE][SA] 🌐 Return URL being sent to API central:', returnUrl);

  let computedTotalCents: number | null = null;
  let productName: string = 'Commande freshmode';
  let meta: Record<string, string> = sanitizeMetadata(input.metadata);
  let products: any[] = []; // ✅ Déclarer au niveau global

  let shop_id: string | null = null;
  let shop_domain: string | null = host; // fallback
  const namespace = 'freshmode';
  let line_items: any[] | undefined;

  /* ---------------- Calcul serveur du montant si orderId présent ---------------- */
  if (!input.priceId) {
    if (!input.orderId) {
      console.error('[STRIPE][SA] ❌ ORDER_ID_REQUIRED');
      throw new Error('ORDER_ID_REQUIRED');
    }

    console.log('[STRIPE][SA] 📊 Step 1: Loading lead from Supabase for orderId:', input.orderId);

    const supabase = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // --- 1ère tentative : order_id classique ---
    let lead: any = null;
    let lastError: any = null;

    console.log('[STRIPE][SA] 🔍 Attempt 1: Searching by order_id =', input.orderId);

    const { data: byOrderId, error: errOrder } = await supabase
      .from('checkout_leads' as any)
      .select('*')
      .eq('order_id', input.orderId)
      .maybeSingle();

    if (errOrder) {
      console.warn('[STRIPE][SA] ⚠️ Attempt 1 failed:', errOrder?.message || errOrder);
      lastError = errOrder;
    } else if (byOrderId) {
      lead = byOrderId;
      console.log('[STRIPE][SA] ✅ Attempt 1 SUCCESS: lead found by order_id');
    } else {
      console.log('[STRIPE][SA] ⚠️ Attempt 1: no lead found by order_id, trying lead_human_order_id');
    }

    if (!lead) {
      // --- 2ème tentative : lead_human_order_id (tm-jul---...) ---
      console.log('[STRIPE][SA] 🔍 Attempt 2: Searching by lead_human_order_id =', input.orderId);

      const { data: byHumanId, error: errHuman } = await supabase
        .from('checkout_leads' as any)
        .select('*')
        .eq('lead_human_order_id', input.orderId)
        .maybeSingle();

      if (errHuman) {
        console.warn('[STRIPE][SA] ⚠️ Attempt 2 failed:', errHuman?.message || errHuman);
        lastError = errHuman;
      } else if (byHumanId) {
        lead = byHumanId;
        console.log('[STRIPE][SA] ✅ Attempt 2 SUCCESS: lead found by lead_human_order_id');
      } else {
        console.log('[STRIPE][SA] ⚠️ Attempt 2: no lead found by lead_human_order_id either');
      }
    }

    if (!lead) {
      console.error('[STRIPE][SA] ═══════════════════════════════════════');
      console.error('[STRIPE][SA] ❌ CRITICAL: Lead not found!');
      console.error('[STRIPE][SA] ═══════════════════════════════════════');
      console.error('[STRIPE][SA] Searched for orderId:', input.orderId);
      console.error('[STRIPE][SA] Last error:', lastError);
      console.error('[STRIPE][SA] ═══════════════════════════════════════');
      throw new Error('LEAD_NOT_FOUND: ' + input.orderId);
    }

    shop_id = (lead as any).shop_id ?? null;
    shop_domain = (lead as any).shop_domain ?? shop_domain;

    products = safeArray((lead as any).products);
    console.log('[STRIPE][SA] lead loaded:', {
      email: (lead as any).email,
      shop_id,
      shop_domain,
      productsCount: products.length,
    });

    let total = 0;
    for (const p of products) {
      const qty = Number(p?.qty ?? p?.quantity ?? 0) || 0;
      const pc = Number(p?.price_cents ?? 0) || 0;
      if (qty > 0 && pc > 0) total += qty * pc;
    }

    if (!Number.isFinite(total) || total <= 0) {
      console.warn('[STRIPE][SA] ⚠ computed total invalid', { total, orderId: input.orderId });
      throw new Error('INVALID_TOTAL');
    }

    computedTotalCents = Math.round(total);

    // ✅ Formate le nom du produit avec les vrais produits (accessoires mode)
    const main = products.find((p: any) => (p?.id ?? '') !== 'insurance') || products[0] || null;
    if (main) {
      // Essaie d'abord les champs de concerts (pour compatibilité)
      const artist = String(main?.artist || '').trim();
      const sessionLabel = String(main?.session_label || '').trim();
      const city = String(main?.city || '').trim();

      // Puis les champs d'accessoires mode
      const name = String(main?.name || main?.title || '').trim();
      const size = String(main?.size || '').trim();

      // Priorise les vrais noms de produits (mode)
      if (name) {
        const parts = [name, size].filter(Boolean);
        productName = parts.join(' — ').slice(0, 120);
      } else if (artist || sessionLabel) {
        // Fallback pour les concerts
        const base = [artist, sessionLabel, city].filter(Boolean).join(' — ');
        if (base) productName = base.slice(0, 120);
      }
    }

    // 🛒 Construction des line_items pour Stripe (Affichage UI)
    line_items = products.map((p: any) => {
      const pName = p.name || p.title || p.artist || 'Produit';
      const pSize = p.size ? ` - ${p.size}` : '';
      const pImage = p.image_url ? [p.image_url] : [];
      const unitAmount = Number(p.price_cents ?? 0);
      const quantity = Number(p.qty ?? p.quantity ?? 1);

      if (unitAmount <= 0) return null;

      return {
        price_data: {
          currency: currency,
          product_data: {
            name: `${pName}${pSize}`,
            images: pImage,
            metadata: {
              product_id: p.id,
              size: p.size,
              color: p.color
            }
          },
          unit_amount: unitAmount,
        },
        quantity: quantity,
      };
    }).filter(Boolean);

    if (hasCredit && computedTotalCents > creditCents) {
      console.warn('[STRIPE][SA] ❌ CREDIT_LIMIT_EXCEEDED', { computedTotalCents, creditCents });
      throw new Error('CREDIT_LIMIT_EXCEEDED');
    }

    meta = {
      ...meta,
      order_id: String(input.orderId),
      computed_total_cents: String(computedTotalCents),
      ...((lead as any)?.email ? { email: String((lead as any).email) } : {}),
    };
  }

  /* ✅ Enrichir TOUJOURS les métadonnées avec les vrais produits */
  const firstProduct = products?.[0] || null;
  meta = {
    ...meta,
    ...(input.orderId ? { order_id: String(input.orderId) } : {}),
    ...(computedTotalCents ? { computed_total_cents: String(computedTotalCents) } : {}),
    ...(input.customerEmail ? { email: String(input.customerEmail) } : {}),
    ...(productName ? { product_name: productName } : {}),
    ...(firstProduct?.image_url ? { product_image: String(firstProduct.image_url) } : {}),
    ...(firstProduct?.name ? { first_product_name: String(firstProduct.name) } : {}),
    ...(products?.length ? { product_count: String(products.length) } : {}),
    shop_id: String(shop_id ?? 'tm'),
    shop_domain: String(shop_domain ?? host),
    namespace,
    source: 'embedded_checkout',
    shop_slug: 'freshmode',
  };

  console.log('[STRIPE][SA] prepared metadata =', meta);

  try {
    console.log('[STRIPE][SA] → calling central API /api/stripe/create-session');
    console.log('[STRIPE][SA] → Central API URL:', centralUrl);

    // Test simple de connectivité avant l'appel principal
    try {
      console.log('[STRIPE][SA] 🔌 Pre-checking API central connectivity...');
      const healthCheck = await fetch(`${centralUrl}/health`, {
        method: 'HEAD',
        signal: AbortSignal.timeout(3000),
      });
      console.log(`[STRIPE][SA] ✅ Central API is reachable (status: ${healthCheck.status})`);
    } catch (healthErr: any) {
      console.warn('[STRIPE][SA] ⚠️ API central health check failed:', healthErr?.message);
      console.warn('[STRIPE][SA] ⚠️ Continuing anyway...');
    }

    const response = await fetch(`${centralUrl}/api/stripe/create-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-origin-host': host,
        'x-origin-proto': proto,
        'x-api-key': process.env.GOARENAPASS_API_KEY!,
        'x-origin-shop': process.env.NEXT_PUBLIC_SHOP_NAME || 'Freshmode',
      },
      body: JSON.stringify({
        ...input,
        currency,
        locale,
        metadata: meta,
        line_items: products.length > 0 ? (typeof line_items !== 'undefined' ? line_items : undefined) : undefined,
        returnUrl, // ✅ Envoyer la returnUrl correcte
      }),
      signal: AbortSignal.timeout(15000), // 15 sec timeout
    });

    console.log('[STRIPE][SA] Response status:', response.status);

    let data;
    try {
      data = await response.json();
    } catch (parseErr: any) {
      console.error('[STRIPE][SA] ❌ Failed to parse response JSON:', parseErr);
      console.error('[STRIPE][SA] Response text:', await response.text());
      throw new Error(`Invalid response from Central API: ${parseErr?.message}`);
    }

    if (!response.ok) {
      console.error('[STRIPE][SA] ❌ Central API error', {
        status: response.status,
        statusText: response.statusText,
        data,
      });
      throw new Error(data?.error || `Central API failed with status ${response.status}`);
    }

    if (!data?.client_secret) {
      console.error('[STRIPE][SA] ❌ No client_secret in response:', data);
      throw new Error('No client_secret in Central API response');
    }

    console.log('[STRIPE][SA] ═══════════════════════════════════════');
    console.log('[STRIPE][SA] ✅ SUCCESS: Received client_secret from central API');
    console.log('[STRIPE][SA] ═══════════════════════════════════════');
    console.log('[STRIPE][SA] Client secret length:', data.client_secret.length);

    return data.client_secret;
  } catch (err: any) {
    console.error('[STRIPE][SA] ═══════════════════════════════════════');
    console.error('[STRIPE][SA] ❌ EXCEPTION in fetchStripeClientSecret');
    console.error('[STRIPE][SA] ═══════════════════════════════════════');
    console.error('[STRIPE][SA] Error message:', err?.message);
    console.error('[STRIPE][SA] Error name:', err?.name);
    console.error('[STRIPE][SA] Error code:', err?.code);
    console.error('[STRIPE][SA] Cause:', err?.cause?.message);
    console.error('[STRIPE][SA] Stack:', err?.stack?.split('\n').slice(0, 5).join('\n'));
    console.error('[STRIPE][SA] ═══════════════════════════════════════');

    throw err;
  }
}
