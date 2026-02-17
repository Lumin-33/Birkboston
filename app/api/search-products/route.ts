import { NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase/server-client";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const shopId = searchParams.get("shopId") || "";
  const maxPriceParam = searchParams.get("maxPrice");
  const limitParam = searchParams.get("limit");

  const maxPrice = maxPriceParam ? Number(maxPriceParam) : null;
  const limit = Math.min(20, Math.max(1, Number(limitParam || "12") || 12));

  const supabase = getSupabaseClient();

  let query = supabase
    .from("products")
    .select("id,name,image_url,price,stock,review_count,stars,brand")
    .eq("is_active", true);

  if (shopId) query = query.eq("shop_id", shopId);
  if (typeof maxPrice === "number" && !Number.isNaN(maxPrice)) {
    query = query.lte("price", maxPrice);
  }
  if (q) query = query.ilike("name", `%${q}%`);

  // Tri : populaire & pas cher
  query = query
    .order("review_count", { ascending: false })
    .order("stars", { ascending: false })
    .order("price", { ascending: true })
    .limit(limit);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ items: data ?? [] });
}
