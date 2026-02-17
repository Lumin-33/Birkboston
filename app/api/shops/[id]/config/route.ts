// app/api/shops/[id]/config/route.ts
import { NextRequest, NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;
    const host = req.headers.get("host")?.toLowerCase() ?? "";
    const hostNoWww = host.replace(/^www\./, "");

    // 🪵 Debug d’entrée
    console.log("[shops/config] id:", id, "host:", host, "hostNoWww:", hostNoWww);

    // 🔁 Fallback domaine
    if (id === "home") {
      const { data, error } = await supabase
        .from("shops")
        .select("id, slug, name, theme_config, settings, custom_domain")
        .or(
          [
            `custom_domain.eq.${host}`,
            `custom_domain.eq.${hostNoWww}`,
            `slug.eq.${host}`,
            `slug.eq.${hostNoWww}`,
          ].join(",")
        )
        .maybeSingle();

      console.log("[shops/config] home →", { data, error });
      if (error || !data) return NextResponse.json({ error: "Not found" }, { status: 404 });

      return NextResponse.json({
        shop: { id: data.id, slug: data.slug, name: data.name },
        theme_config: data.theme_config ?? {},
        ui_config: data.settings?.ui_config ?? {},
        settings: data.settings ?? {},
      });
    }

    // ✅ Normalisation alias
    let shopKey = id.toLowerCase();
    if (shopKey === "ticketsmaster" || hostNoWww === "acces-concert.fr") {
      shopKey = "acces-concert";
    }

    console.log("[shops/config] lookup shopKey:", shopKey);

    const { data, error } = await supabase
      .from("shops")
      .select("id, slug, name, theme_config, settings, custom_domain")
      .or(
        [
          `slug.eq.${shopKey}`,
          `custom_domain.eq.${shopKey}`,
          `custom_domain.eq.${host}`,
          `custom_domain.eq.${hostNoWww}`,
        ].join(",")
      )
      .maybeSingle();

    console.log("[shops/config] result:", { data, error });

    if (error || !data) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({
      shop: { id: data.id, slug: data.slug, name: data.name },
      theme_config: data.theme_config ?? {},
      ui_config: data.settings?.ui_config ?? {},
      settings: data.settings ?? {},
    });
  } catch (e) {
    console.error("[shops/config] GET error", e);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
