import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

/* ---------------------------------------------
   Supabase Admin (Service Role)
--------------------------------------------- */
function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  if (!url || !key) throw new Error("Supabase env vars manquantes");
  return createClient(url, key);
}

/* ---------------------------------------------
   Champs autorisés pour update()
--------------------------------------------- */
const ALLOWED = [
  "artist",
  "city",
  "venue",
  "slug",
  "image_url",
  "images",
  "from_price",
  "scarcity",
  "is_on_sale_soon",
  "is_active",
  "shop_id",
  "category",
  "date_range",
  "flags", // ← AJOUTÉ
] as const;

type AllowedKey = (typeof ALLOWED)[number];

/* ---------------------------------------------
   Sécurisation + filtrage du body PATCH
--------------------------------------------- */
function pickAllowed(body: any) {
  const out: Record<string, any> = {};

  // Si l'utilisateur envoie "image" au lieu de "image_url"
  if (typeof body?.image === "string" && !body.image_url) {
    out.image_url = body.image;
  }

  // On filtre uniquement les champs autorisés
  for (const k of ALLOWED as readonly AllowedKey[]) {
    if (body[k] !== undefined) {
      out[k] = body[k];
    }
  }

  // Nettoyage du champ images []
  if (out.images && !Array.isArray(out.images)) {
    out.images = null;
  }
  if (Array.isArray(out.images)) {
    out.images = out.images.filter(
      (x: any) => typeof x === "string" && x.trim()
    );
  }

  // Nettoyage from_price & scarcity (integer >= 0)
  if (out.from_price != null) {
    const n = Number(out.from_price);
    out.from_price = Number.isFinite(n) && n >= 0 ? n : 0;
  }

  if (out.scarcity != null) {
    const n = Number(out.scarcity);
    out.scarcity = Number.isFinite(n) && n >= 0 ? n : 0;
  }

  // Nettoyage flags (JSONB)
  if (out.flags != null) {
    if (typeof out.flags !== "object") {
      out.flags = {};
    }
  }

  return out;
}

/* ---------------------------------------------
   GET /api/events/[id]
--------------------------------------------- */
export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const supabase = admin();

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }

  return NextResponse.json({
    ...data,
    image: (data as any).image_url ?? null,
  });
}

/* ---------------------------------------------
   PATCH /api/events/[id]
--------------------------------------------- */
export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const supabase = admin();

  const body = await req.json().catch(() => ({}));
  const updates = pickAllowed(body);

  if (!Object.keys(updates).length) {
    return NextResponse.json(
      { error: "Rien à mettre à jour" },
      { status: 400 }
    );
  }

  console.log("🟦 [PATCH EVENT] updates envoyés à Supabase =", updates);

  const { data, error } = await supabase
    .from("events")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  // 🔥 LOG COMPLET DE L'ERREUR SUPABASE
  if (error) {
    console.error("❌ SUPABASE UPDATE ERROR =", error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    ...data,
    image: (data as any).image_url ?? null,
  });
}

/* ---------------------------------------------
   DELETE /api/events/[id]
--------------------------------------------- */
export async function DELETE(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const supabase = admin();

  const { error } = await supabase.from("events").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
