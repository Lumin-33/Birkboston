//app/api/dashboard/upload-event/route.ts
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";
import { randomUUID } from "crypto";

const toNum = (v: any) =>
  v === undefined || v === null || v === "" || Number.isNaN(Number(v))
    ? null
    : Number(v);

const parseJson = <T = any>(v: any, fallback: T): T => {
  try {
    if (v === undefined || v === null || v === "") return fallback;
    if (typeof v === "string") return JSON.parse(v) as T;
    if (typeof v === "object") return v as T;
  } catch {}
  return fallback;
};

async function uploadToStorage(file: File, keyPrefix: string) {
  const ext = file.name.split(".").pop() || "jpg";
  const path = `${keyPrefix}/${randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, file, {
    contentType: file.type || "image/jpeg",
  });
  if (error) throw new Error(error.message);
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${path}`;
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();

    // requis
    const shop_id = String(formData.get("shop_id") || "");
    const artist = String(formData.get("artist") || "");
    const slug = String(formData.get("slug") || "");
    const city = String(formData.get("city") || "");
    const venue = String(formData.get("venue") || "");
    if (!shop_id || !artist || !slug || !city || !venue) {
      return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 });
    }

    // optionnels
    const category = (formData.get("category") as string) || null;
    const date_range = (formData.get("date_range") as string) || null;
    const scarcity = toNum(formData.get("scarcity"));
    const is_on_sale_soon = String(formData.get("is_on_sale_soon") || "") === "true";
    const is_active = String(formData.get("is_active") || "true") === "true";
    const flags = parseJson<Record<string, any>>(formData.get("flags"), {});

    // prix (euros -> cents)
    const from_price_euro = Number(formData.get("from_price") || "0");
    if (!(from_price_euro > 0)) {
      return NextResponse.json({ success: false, error: "from_price must be > 0" }, { status: 400 });
    }
    const from_price = Math.round(from_price_euro * 100);

    // images
    const files = formData.getAll("images") as File[];
    const images: string[] = [];
    for (const f of files) {
      if (!f || !f.name) continue;
      images.push(await uploadToStorage(f, `events/${slug}`));
    }
    const image_url = images[0] || null;

    // insert event  ✅ image_url + images (jsonb)
    const eventId = randomUUID();
    const { error: insertError } = await supabase.from("events").insert({
      id: eventId,
      shop_id,
      artist,
      slug,
      city,
      venue,
      category,
      date_range,
      from_price,
      scarcity,
      is_on_sale_soon,
      flags,
      image_url,
      images, // array -> jsonb
      is_active,
    });

    if (insertError) {
      console.error(insertError);
      return NextResponse.json({ success: false, error: insertError.message }, { status: 500 });
    }

    // sessions optionnelles
    const sessions = parseJson<any[]>(formData.get("sessions_json"), []);
    if (Array.isArray(sessions) && sessions.length) {
      const rows = sessions.map((s) => ({
        id: randomUUID(),
        event_id: eventId,
        starts_at: s.starts_at ?? null,
        starts_at_label: s.starts_at_label ?? null,
        seatmap_url: s.seatmap_url ?? null,
        categories: Array.isArray(s.categories) ? s.categories : [],
        is_active: s.is_active ?? true,
      }));
      const { error: sessErr } = await supabase.from("event_sessions").insert(rows);
      if (sessErr) console.error(sessErr); // non bloquant
    }

    return NextResponse.json({ success: true, id: eventId });
  } catch (e) {
    console.error("upload-event error", e);
    return NextResponse.json({ success: false, error: "Unexpected error" }, { status: 500 });
  }
}
