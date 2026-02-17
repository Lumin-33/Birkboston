/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/admin/upload-event-image/route.ts
import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { existsSync } from "fs";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  try {
    const DEFAULT_ARTIST_IMAGE = "https://www.acces-concert.fr/uploads/events/artist-1768401508180-Bruno-mars.jpeg";
    const DEFAULT_BANNER_IMAGE = "https://www.acces-concert.fr/uploads/events/banner-1768398240834-banner-bruno.png";

    // Accept either admin or legacy send-email secret
    const headerSecret =
      req.headers.get("x-admin-secret") || req.headers.get("x-send-email-secret");
    const expectedSecret =
      process.env.ADMIN_ACTION_SECRET ||
      process.env.NEXT_PUBLIC_ADMIN_ACTION_SECRET ||
      process.env.SEND_EMAIL_SECRET;

    if (!expectedSecret || headerSecret !== expectedSecret) {
      console.log("Unauthorized upload attempt - invalid secret", headerSecret);
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const type = formData.get("type") as string; // "banner" or "artist"

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Generate unique filename
    const timestamp = Date.now();
    const filename = `${type}-${timestamp}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

    // If supabase creds are present, upload to storage (works in production)
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY
      );

      const pathInBucket = `events/${filename}`;

      try {
        const { error: uploadErr } = await supabase.storage
          .from("events")
          .upload(pathInBucket, buffer, { upsert: true, contentType: file.type || "application/octet-stream" });

        if (uploadErr) {
          console.error("Upload to supabase failed", uploadErr);
          throw uploadErr;
        }

        const { data } = supabase.storage.from("events").getPublicUrl(pathInBucket);
        const publicUrl = data?.publicUrl || `${baseUrl}/uploads/events/${filename}`;

        console.log(`✅ Image uploaded to Supabase: ${pathInBucket}`);
        console.log(`   Public URL: ${publicUrl}`);

        return NextResponse.json({ success: true, url: publicUrl, filename });
      } catch (err: any) {
        const isBucketMissing = err?.message?.toLowerCase?.().includes("bucket not found") || err?.status === 400 || err?.statusCode === "404";
        const fallbackUrl = type === "artist" ? DEFAULT_ARTIST_IMAGE : DEFAULT_BANNER_IMAGE;
        console.error("Upload to Supabase failed, using fallback", err?.message);
        if (isBucketMissing) {
          console.error("Supabase bucket 'events' is missing. Create it or set public policy.");
        }
        // Continue with fallback URL instead of 500
        return NextResponse.json({ success: false, url: fallbackUrl, filename, warning: err?.message });
      }
    }

    // Fallback: local filesystem (dev/local only)
    const uploadsDir = path.join(process.cwd(), "public", "uploads", "events");
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true });
    }
    const filepath = path.join(uploadsDir, filename);
    await writeFile(filepath, buffer);

    const absoluteUrl = `${baseUrl}/uploads/events/${filename}`;
    console.log(`✅ Image uploaded locally: ${filename}`);
    console.log(`   Public URL: ${absoluteUrl}`);

    return NextResponse.json({ success: true, url: absoluteUrl, filename });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: error?.message || "Upload failed" },
      { status: 500 }
    );
  }
}
