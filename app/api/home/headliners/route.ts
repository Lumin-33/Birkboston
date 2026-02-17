// app/api/home/headliners/route.ts
import { NextResponse } from "next/server";

export const runtime = "edge"; // pas de Node/pg

// Colonnes utiles au front (subset ok)
const EVENT_COLS = [
  "slug",
  "artist",
  "from_price",
  "date_range",
  "venue",
  "city",
  "category",
  "flags",
  "is_on_sale_soon",
  "image_url",
  "images",
  "created_at",
].join(",");

function supabaseHeaders() {
  const apikey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  if (!apikey) return undefined;
  return {
    apikey,
    Authorization: `Bearer ${apikey}`,
  } as Record<string, string>;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const shopId = searchParams.get("shopId") || "";
  const limit = Number(searchParams.get("limit") || 10) || 10;

  const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const headers = supabaseHeaders();

  // Si env manquants → on renvoie vide pour laisser le fallback client faire le job
  if (!SUPABASE_URL || !headers) {
    return NextResponse.json({ items: [] }, { status: 200 });
  }

  try {
    const qs = new URLSearchParams();
    qs.set("select", EVENT_COLS);
    if (shopId) qs.set("shop_id", `eq.${shopId}`);
    qs.set("is_active", "eq.true");
    qs.set("order", "created_at.desc");
    qs.set("limit", String(Math.max(1, Math.min(50, limit))));

    const url = `${SUPABASE_URL}/rest/v1/events?${qs.toString()}`;
    const res = await fetch(url, { headers, cache: "no-store" });

    if (!res.ok) {
      // on fail-soft pour que le front prenne le fallback (top 10 par createdAt local)
      return NextResponse.json({ items: [] }, { status: 200 });
    }

    const rows = await res.json();
    const items = Array.isArray(rows) ? rows : [];
    return NextResponse.json({ items }, { status: 200 });
  } catch {
    return NextResponse.json({ items: [] }, { status: 200 });
  }
}