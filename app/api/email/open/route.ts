// app/api/email/open/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase.types";

export const runtime = "nodejs"; // Buffer requis (pas d’Edge)

export async function GET(req: NextRequest) {
  try {
    const supabase = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get("orderId");
    const email = searchParams.get("email");

    if (orderId && email) {
      // La table n’est pas typée dans Database → cast local pour éviter 'never'
      try {
        await (supabase as any)
          .from("email_opens" as any)
          .insert([{ order_id: String(orderId), email: String(email) }] as any);
      } catch (e) {
        // best-effort: on log mais on ne casse pas la réponse du pixel
        console.warn("email_opens insert failed:", e);
      }
    }

    // Pixel 1x1 transparent (GIF)
    const pixel = Buffer.from(
      "R0lGODlhAQABAPAAAAAAAAAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==",
      "base64"
    );

    return new NextResponse(pixel, {
      status: 200,
      headers: {
        "Content-Type": "image/gif",
        "Content-Length": pixel.length.toString(),
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        "Pragma": "no-cache",
        "Expires": "0",
      },
    });
  } catch (e) {
    console.error("❌ email open pixel error:", e);
    // Toujours renvoyer un 200 avec un pixel vide pour ne pas casser l’affichage
    return new NextResponse(new Uint8Array(0), {
      status: 200,
      headers: { "Content-Type": "image/gif" },
    });
  }
}
