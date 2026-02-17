import { NextRequest, NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;
    const host = req.headers.get("host")?.toLowerCase() ?? "";

    let shopKey = id.toLowerCase();
    if (shopKey === "ticketsmaster") shopKey = "acces-concert";
    if (host.includes("acces-concert.fr")) shopKey = "acces-concert";

    let shopRow: any = null;
    let error: any = null;

    if (UUID_RE.test(id)) {
      // ✅ Recherche par ID
      const { data, error: err } = await supabase
        .from("shops")
        .select("id, slug, name, theme_config, settings, custom_domain")
        .eq("id", id)
        .maybeSingle();
      shopRow = data;
      error = err;
    } else {
      // ✅ Recherche par slug / domaine
      const { data, error: err } = await supabase
        .from("shops")
        .select("id, slug, name, theme_config, settings, custom_domain")
        .or(
          `slug.eq.${shopKey},custom_domain.eq.${shopKey},custom_domain.eq.${host}`
        )
        .maybeSingle();
      shopRow = data;
      error = err;
    }

    if (error || !shopRow) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

   // extrait simplifié dans /app/api/shops/[id]/route.ts
const { data: heroRows } = await supabase
  .from("media_assets")
  .select("id, url, name, position, created_at")
  .eq("shop_id", shopRow.id)
  .eq("is_hero", true)
  .order("position", { ascending: true })
  .order("created_at", { ascending: true });

const heroImages = (heroRows || []).map((row) => ({
  id: row.id,
  url: row.url,
  name: row.name ?? "",
  position: row.position ?? null,
}));

const settings = {
  ...(shopRow.settings ?? {}),
  tmHero: {
    ...(shopRow.settings?.tmHero ?? {}),
    images: heroImages.map((h) => h.url),
    imagesMeta: heroImages,
  },
};

    return NextResponse.json({
      shop: { id: shopRow.id, slug: shopRow.slug, name: shopRow.name },
      theme_config: shopRow.theme_config ?? {},
      ui_config: settings?.ui_config ?? {},
      settings,
    });
  } catch (e) {
    console.error("[shops/config] GET error", e);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
