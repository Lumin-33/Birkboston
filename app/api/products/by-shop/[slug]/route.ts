//app/api/products/by-shop/[slug]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import supabase from '@/lib/supabase/service-client';
import { createClient } from "@supabase/supabase-js";

const publicSupabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/* --------------------------------- helpers -------------------------------- */

function parseJSON<T>(val: unknown, fallback: T): T {
  try {
    if (val == null) return fallback;
    if (typeof val === 'string') return JSON.parse(val) as T;
    return val as T;
  } catch {
    return fallback;
  }
}

function parseSizes(val: unknown): (string | number)[] {
  if (Array.isArray(val)) return val as (string | number)[];
  if (typeof val === 'string') {
    try {
      const j = JSON.parse(val);
      if (Array.isArray(j)) return j as (string | number)[];
    } catch {
      return val
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

/** Résout giftItems[].productId → product minimal avec image (fallback via images[0]) */
async function resolveBundlesWithGifts(rawBundles: any[]): Promise<any[]> {
  const bundles = Array.isArray(rawBundles) ? rawBundles : [];
  const giftIds: string[] = [];
  for (const b of bundles) {
    const items = Array.isArray(b?.giftItems) ? b.giftItems : [];
    for (const it of items) {
      const id = String(it?.productId ?? '').trim();
      if (id && !giftIds.includes(id)) giftIds.push(id);
    }
  }
  if (giftIds.length === 0) return bundles;

  const { data: gifts, error: giftsErr } = await publicSupabase
    .from('products')
    .select('id, name, price, stock, image_url, slug, images')
    .in('id', giftIds);

  if (giftsErr) {
    console.error('[by-shop] resolveBundlesWithGifts error:', giftsErr.message);
    return bundles;
  }

  const productsById = (gifts ?? []).reduce((acc: Record<string, any>, p: any) => {
    let img: string | null = p?.image_url ?? null;
    if (!img) {
      const imgs = parseJSON<any[]>(p?.images, Array.isArray(p?.images) ? p.images : []);
      if (imgs?.length) img = typeof imgs[0] === 'string' ? imgs[0] : (imgs[0]?.url ?? null);
    }
    acc[p.id] = {
      id: p.id,
      name: p.name,
      price: p.price ?? null,
      stock: p.stock ?? null,
      image_url: img,
      slug: p.slug ?? null,
    };
    return acc;
  }, {});

  return bundles.map((b: any) => {
    const items = Array.isArray(b?.giftItems) ? b.giftItems : [];
    const resolved = items.map((it: any) => ({
      productId: it.productId,
      quantity: (typeof it.quantity === 'number' ? it.quantity : it.qty) ?? 1,
      product: productsById[it.productId] ?? null,
    }));
    return { ...b, giftProductsResolved: resolved };
  });
}

async function toProduct(p: any) {
  const sizes =
    Array.isArray(p?.sizes_json) && p.sizes_json.length > 0
      ? (p.sizes_json as (string | number)[])
      : parseSizes(p?.sizes);

  const colors = parseJSON<{ id: string; swatch: string }[]>(p?.colors, []);
  const rawBundles = parseJSON<any[]>(p?.bundles, []);
  const images = parseJSON<any[]>(
    p?.images,
    Array.isArray(p?.images) ? (p.images as any[]) : []
  );

  const bundles = await resolveBundlesWithGifts(rawBundles);

  return {
    ...p,
    sizes,
    colors,
    bundles,
    default_bundle: p?.default_bundle ?? null,
    image_url: p?.image_url,
    images,
  };
}

/* ---------------------------------- route --------------------------------- */

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await ctx.params;
    const shopSlug = (slug || '').toLowerCase();

    const { data: shop, error: shopErr } = await publicSupabase
      .from('shops')
      .select('id')
      .eq('slug', shopSlug)
      .maybeSingle();

    if (shopErr || !shop?.id) {
      return NextResponse.json({ error: 'Shop introuvable' }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const wantedSlug = (searchParams.get('slug') || '').trim();
    const listParam = searchParams.get('list') ?? searchParams.get('mode');
    const many = listParam === '1' || listParam === 'true' || listParam === 'list';

    const limitParam = Number(searchParams.get('limit') ?? (many ? '48' : '1'));
    const limit = Math.max(1, Math.min(limitParam, 200));
    const offset = Math.max(0, Number(searchParams.get('offset') ?? '0'));

    const isSolena = shopSlug === 'freshmode';
    const activeParam = searchParams.get('is_active');
    const defaultOnlyActive = isSolena ? false : true;
    const onlyActive =
      activeParam == null ? defaultOnlyActive : /^(1|true)$/i.test(activeParam);

    if (wantedSlug) {
      let q = publicSupabase.from('products').select('*').eq('shop_id', shop.id).eq('slug', wantedSlug).limit(1);
      if (onlyActive) q = q.eq('is_active', true);
      const { data: rows, error } = await q;
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      const item = rows?.[0] ? await toProduct(rows[0]) : null;
      if (!item) return NextResponse.json({ error: 'Produit introuvable' }, { status: 404 });
      return NextResponse.json(item, { headers: { 'cache-control': 'no-store' } });
    }

    let query: any = publicSupabase
      .from('products')
      .select('*')
      .eq('shop_id', shop.id)
      .order('created_at', { ascending: false });
    if (onlyActive) query = query.eq('is_active', true);

    if (many) {
      if (offset) query = query.range(offset, offset + limit - 1);
      else query = query.limit(limit);

      const { data: rows, error } = await query;
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      const items = await Promise.all((rows ?? []).map((r: any) => toProduct(r)));
      return NextResponse.json(
        { items, count: items.length, product: items[0] ?? null, latest: items[0] ?? null, latestActive: items[0] ?? null },
        { headers: { 'cache-control': 'no-store' } }
      );
    }

    const { data: rowsActive, error: activeErr } = await query.limit(1);
    if (activeErr) return NextResponse.json({ error: activeErr.message }, { status: 500 });

    let p: any | null = rowsActive?.[0] ?? null;
    if (!p) {
      const { data: rowsAny, error: anyErr } = await publicSupabase
        .from('products')
        .select('*')
        .eq('shop_id', shop.id)
        .order('created_at', { ascending: false })
        .limit(1);
      if (anyErr) return NextResponse.json({ error: anyErr.message }, { status: 500 });
      p = rowsAny?.[0] ?? null;
    }
    if (!p) return NextResponse.json({ error: 'Aucun produit' }, { status: 404 });

    const item = await toProduct(p);
    return NextResponse.json(item, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    console.error('[api/products/by-shop] error', e);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
