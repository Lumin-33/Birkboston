import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";

/**
 * GET /api/festivals
 * Récupère tous les festivals avec leurs artistes et tickets
 */
export async function GET() {
    try {
        // 1️⃣ Récupération des festivals
        const { data: festivals, error } = await supabase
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
            .eq("type", "festival")
            .order("created_at", { ascending: false });

        if (error) {
            console.error("[GET /api/festivals] Supabase error:", error);
            return NextResponse.json(
                { success: false, error: error.message },
                { status: 500 }
            );
        }

        // 2️⃣ Formater les données pour le frontend
        const formatted = (festivals || []).map((f) => ({
            id: f.id,
            name: f.artist, // le champ "artist" contient ici le nom du festival
            slug: f.slug,
            city: f.city,
            venue: f.venue,
            category: f.category,
            dateRange: f.date_range,
            fromPrice: f.from_price ? f.from_price / 100 : null, // € au lieu de centimes
            scarcity: f.scarcity,
            isOnSaleSoon: f.is_on_sale_soon,
            isActive: f.is_active,
            imageUrl: f.image_url,
            images: f.images || [],
            flags: f.flags || {},
            shopId: f.shop_id,
            createdAt: f.created_at,
            updatedAt: f.updated_at,
            artists: (f.festival_artists || []).map((a: any) => ({
                id: a.id,
                name: a.name,
                startsAt: a.starts_at,
                artist_image_url: a.artist_image_url || null, // ✅ ajouté ici
                tickets: Array.isArray(a.tickets)
                    ? a.tickets.map((t: any) => ({
                        name: t.name,
                        price: t.price ? t.price / 100 : 0,
                    }))
                    : [],
            })),
        }));

        return NextResponse.json({ success: true, count: formatted.length, festivals: formatted });
    } catch (e: any) {
        console.error("[GET /api/festivals] Unexpected error:", e);
        return NextResponse.json(
            { success: false, error: "Unexpected server error" },
            { status: 500 }
        );
    }
}

/**
 * GET /api/festivals/[id]
 * Récupère un festival unique par ID
 */
export async function GET_BY_ID(id: string) {
    try {
        const { data, error } = await supabase
            .from("events")
            .select(
                `
        *,
        festival_artists (
          id,
          name,
          starts_at,
          tickets
        )
      `
            )
            .eq("id", id)
            .eq("type", "festival")
            .single();

        if (error) {
            console.error("[GET /api/festivals/:id] Supabase error:", error);
            return NextResponse.json(
                { success: false, error: error.message },
                { status: 404 }
            );
        }

        if (!data) {
            return NextResponse.json(
                { success: false, error: "Festival not found" },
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
            isOnSaleSoon: data.is_on_sale_soon,
            isActive: data.is_active,
            imageUrl: data.image_url,
            images: data.images || [],
            flags: data.flags || {},
            createdAt: data.created_at,
            updatedAt: data.updated_at,
            artists: (data.festival_artists || []).map((a: any) => ({
                id: a.id,
                name: a.name,
                startsAt: a.starts_at,
                tickets: Array.isArray(a.tickets)
                    ? a.tickets.map((t: any) => ({
                        name: t.name,
                        price: t.price ? t.price / 100 : 0,
                    }))
                    : [],
            })),
        };

        return NextResponse.json({ success: true, festival: formatted });
    } catch (e: any) {
        console.error("[GET /api/festivals/:id] Unexpected error:", e);
        return NextResponse.json(
            { success: false, error: "Unexpected server error" },
            { status: 500 }
        );
    }
}
