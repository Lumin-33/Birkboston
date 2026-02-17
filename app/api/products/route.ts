// /app/api/products/route.ts
import { NextRequest, NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";
import { createClient } from "@supabase/supabase-js";

const publicSupabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

function escLike(s: string) {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}

// GET: liste paginée + filtre + search
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const page  = parseInt(searchParams.get("page")  || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "8", 10);
    const offset = (page - 1) * limit;

    // compat: accepte shopId OU shop_id
    const shopId = (searchParams.get("shopId") || searchParams.get("shop_id")) ?? "";
    const search = (searchParams.get("search") || "").trim();

    // ----- COUNT (pour pagination)
  let countQuery = publicSupabase.from("products").select("*", { count: "exact", head: true });
  if (shopId && shopId !== "all") countQuery = countQuery.eq("shop_id", shopId);
  if (search) countQuery = countQuery.ilike("name", `%${escLike(search)}%`);
  const { count, error: countErr } = await countQuery;
    if (countErr) throw countErr;

    // ----- DATA
    let dataQuery = publicSupabase
      .from("products")
      .select("*, category:categories(name)")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (shopId && shopId !== "all") dataQuery = dataQuery.eq("shop_id", shopId);
    if (search) dataQuery = dataQuery.ilike("name", `%${escLike(search)}%`);

    const { data, error } = await dataQuery;
    if (error) throw error;

    const result = (data || []).map((p: any) => ({
      ...p,
      category_name: p.category?.name ?? null,
    }));

    return NextResponse.json({ data: result, total: count ?? 0 }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ data: [], total: 0, error: err?.message || "Erreur" }, { status: 500 });
  }
}

// POST: création JSON (optionnelle si tu utilises déjà /api/dashboard/upload-product pour le multipart)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // champs de base
    const {
      shop_id, name, description, price, old_price, stock,
      is_active = true, slug,
      category_id, color, sizes, brand,
      // nouveaux champs vitrines
      review_count = 0, stars = 0, promo_badge, stock_label,
      colors = [], sizes_json = [], bundles = [], default_bundle,
      // images
      images = [],
    } = body;

    if (!shop_id || !name || price === undefined) {
      return NextResponse.json({ error: "shop_id, name, price requis" }, { status: 400 });
    }

    const finalSlug =
      slug ||
      name.toLowerCase().replace(/[^a-z0-9]+/gi, "-").replace(/(^-|-$)/g, "");

    const payload: any = {
      shop_id,
      name,
      slug: finalSlug,
      description: description ?? null,
      price: Number(price),
      old_price: old_price != null ? Number(old_price) : null,
      stock: stock != null ? Number(stock) : 0,
      is_active: !!is_active,
      category_id: category_id ?? null,
      color: color ?? null,          // legacy
      sizes: sizes ?? null,          // legacy CSV
      brand: brand ?? null,
      // vitrines
      review_count: Number(review_count) || 0,
      stars: Math.max(0, Math.min(5, Number(stars) || 0)),
      promo_badge: promo_badge ?? null,
      stock_label: stock_label ?? null,
      colors,           // JSONB
      sizes_json,       // JSONB
      bundles,          // JSONB
      default_bundle: default_bundle ?? null,
      // images
      images: Array.isArray(images) ? images : [],
      image_url: Array.isArray(images) && images.length ? images[0] : null,
    };

    const { data, error } = await supabase.from("products").insert(payload).select().single();
    if (error) throw error;

    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || "Erreur" }, { status: 500 });
  }
}
