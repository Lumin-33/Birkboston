import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";

/**
 * GET /api/festivals/[slug]
 * Récupère un festival unique par son slug
 */
export async function GET(
  req: Request,
  { params }: { params: { slug: string } }
) {
  const { slug } = params;

  try {
    const { data, error } = await supabase
      .from("events")
      .select(
        `
        id,
        artist,
        slug,
        city,
        venue,
        date_range,
        from_price,
        scarcity,
        seatmap_image_url,
        image_url,
        images,
        is_on_sale_soon,
        is_active,
        created_at,
        updated_at,
        category,
        type,
        flags,
        shop_id,
        festival_artists (
          id,
          name,
          starts_at,
          tickets,
          artist_image_url
        )
      `
      )
      .eq("slug", slug)
      .eq("type", "festival")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { success: false, error: error?.message || "Festival not found" },
        { status: 404 }
      );
    }

    const formatted = {
      id: data.id,
      name: data.artist,
      slug: data.slug,
      city: data.city,
      venue: data.venue,
      category: data.category,
      dateRange: data.date_range,
      fromPrice: data.from_price ? data.from_price / 100 : null,
      scarcity: data.scarcity,
      seatmap_image_url: data.seatmap_image_url,
      isOnSaleSoon: data.is_on_sale_soon,
      isActive: data.is_active,
      imageUrl: data.image_url,
      images: data.images || [],
      flags: data.flags || {},
      shopId: data.shop_id,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      artists: (data.festival_artists || []).map((a: any) => ({
        id: a.id,
        name: a.name,
        startsAt: a.starts_at,
        artist_image_url: a.artist_image_url,
        tickets: Array.isArray(a.tickets)
          ? a.tickets.map((t: any) => ({
              name: t.name,
              price: t.price ? t.price / 100 : 0,
            }))
          : [],
      })),
    };

    return NextResponse.json({ success: true, festival: formatted });
  } catch (e) {
    console.error("[GET /api/festivals/:slug] Unexpected error:", e);
    return NextResponse.json(
      { success: false, error: "Unexpected server error" },
      { status: 500 }
    );
  }
}
