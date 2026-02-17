// app/api/media/insert-hero/route.ts
import { NextResponse } from "next/server";
import supabaseService from "@/lib/supabase/service-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file") as File | null;
  const shopId =
    (form.get("shop_id") as string | null) ||
    (form.get("shopId") as string | null);

  if (!file || !shopId) {
    return NextResponse.json(
      { error: "file et shop_id requis" },
      { status: 400 }
    );
  }

  const ext = file.name.split(".").pop() || "bin";
  const path = `hero/${shopId}/${Date.now()}.${ext}`;

  // Upload dans le bucket "media"
  const { error: upErr } = await supabaseService.storage
    .from("media")
    .upload(path, file, { cacheControl: "3600", upsert: false });

  if (upErr) {
    return NextResponse.json({ error: upErr.message }, { status: 500 });
  }

  const { data: pub } = supabaseService.storage.from("media").getPublicUrl(path);

  // Insert DB (RLS bypass via service key)
  const row = {
    shop_id: shopId,
    name: file.name,
    url: pub?.publicUrl ?? `/${path}`,
    type: file.type,
    size: file.size,
    is_hero: true,
  };

  const { data, error } = await supabaseService
    .from("media_assets")
    .insert(row)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}
