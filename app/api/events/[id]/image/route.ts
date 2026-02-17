// app/api/events/[eventId]/image/route.ts
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";
import { randomUUID } from "crypto";

async function uploadToStorage(
  file: Blob & { name?: string; type?: string },
  keyPrefix: string
) {
  const filename = (file as any).name || "upload.jpg";
  const ext = (filename.split(".").pop() || "jpg").toLowerCase();
  const path = `${keyPrefix}/${randomUUID()}.${ext}`;

  const { error } = await supabase.storage.from("media").upload(path, file, {
    contentType: (file as any).type || "image/jpeg",
    upsert: false,
  });
  if (error) throw new Error(error.message);

  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${path}`;
}

function isFileLike(v: any): v is Blob {
  return v && typeof v === "object" && typeof v.arrayBuffer === "function" && typeof v.size === "number";
}

// ✅ on prend TOUTES les entrées FormData et on garde les blobs (peu importe la clé)
function gatherFiles(fd: FormData): (Blob & { name?: string; type?: string })[] {
  const out: (Blob & { name?: string; type?: string })[] = [];
  for (const [, v] of fd.entries()) {
    if (isFileLike(v)) out.push(v as any);
  }
  return out;
}

export async function POST(
  req: Request,
  { params }: { params: { eventId: string } }
) {
  try {
    const { eventId } = params;
    if (!eventId) {
      return NextResponse.json(
        { success: false, error: "Missing event id" },
        { status: 400 }
      );
    }

    const formData = await req.formData();

    // (debug utile en dev)
    if (process.env.NODE_ENV !== "production") {
      const keys = Array.from(formData.keys());
      console.log("[/api/events/[eventId]/image] form keys:", keys);
    }

    const files = gatherFiles(formData);
    if (!files.length) {
      return NextResponse.json(
        { success: false, error: "No file provided (multipart/form-data empty)" },
        { status: 400 }
      );
    }

    // Récupère l’event (slug + images actuelles)
    const { data: ev, error: evErr } = await supabase
      .from("events")
      .select("slug, images, image_url")
      .eq("id", eventId)
      .single();

    if (evErr || !ev) {
      return NextResponse.json(
        { success: false, error: "Event not found" },
        { status: 404 }
      );
    }

    const baseKey = `events/${(ev.slug as string) || eventId}`;
    const uploaded: string[] = [];
    for (const f of files) {
      uploaded.push(await uploadToStorage(f, baseKey));
    }

    const nextImageUrl = uploaded[0] || ev.image_url || null;
    const prevImages: string[] = Array.isArray(ev.images) ? ev.images : [];
    const merged = [...uploaded, ...prevImages];

    const { error: upErr } = await supabase
      .from("events")
      .update({ image_url: nextImageUrl, images: merged })
      .eq("id", eventId);

    if (upErr) {
      return NextResponse.json(
        { success: false, error: upErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, url: nextImageUrl, urls: uploaded });
  } catch (e: any) {
    console.error("image upload error", e);
    return NextResponse.json(
      { success: false, error: e?.message || "Unexpected error" },
      { status: 500 }
    );
  }
}
