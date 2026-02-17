// app/api/media/list-hero/route.ts
import { NextResponse } from "next/server";
import supabaseService from "@/lib/supabase/service-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type HeroRow = {
  id: string;
  url: string;
  name: string;
  created_at: string | null;
  position?: number | null;
};

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const shopId = searchParams.get("shop_id") || searchParams.get("shopId");
  if (!shopId) {
    return NextResponse.json({ error: "shop_id requis" }, { status: 400 });
  }

  // ✅ Requête simplifiée : uniquement les colonnes existantes
  const { data, error } = await supabaseService
    .from("media_assets")
    .select("id, url, name, position, created_at")
    .eq("shop_id", shopId)
    .eq("is_hero", true)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { data: data ?? [] },
    { headers: { "cache-control": "no-store" } }
  );
}
