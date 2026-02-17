// app/api/media/delete-hero/route.ts
import { NextResponse } from "next/server";
import supabaseService from "@/lib/supabase/service-client";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "id requis" }, { status: 400 });
    }

    // 1️⃣ Récupère la row (pour savoir où est stocké le fichier)
    const { data: row, error: selectErr } = await supabaseService
      .from("media_assets")
      .select("id, url")
      .eq("id", id)
      .maybeSingle();

    if (selectErr || !row) {
      return NextResponse.json(
        { error: selectErr?.message || "Media non trouvé" },
        { status: 404 }
      );
    }

    // 2️⃣ Supprime le fichier du bucket Supabase si présent
    if (row.url.includes("/storage/v1/object/")) {
      const parts = row.url.split("/media/");
      if (parts[1]) {
        const path = parts[1]; // ex: hero/<uuid>/<file>.jpg
        const { error: storageErr } = await supabaseService.storage
          .from("media")
          .remove([path]);
        if (storageErr) {
          console.error("[delete-hero] storage error", storageErr.message);
        }
      }
    }

    // 3️⃣ Supprime la row en DB
    const { error: delErr } = await supabaseService
      .from("media_assets")
      .delete()
      .eq("id", id);

    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error("[delete-hero] error", e);
    return NextResponse.json({ error: e.message || "server" }, { status: 500 });
  }
}
