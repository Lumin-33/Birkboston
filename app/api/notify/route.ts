// app/api/notify/route.ts
import { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    // corps x-www-form-urlencoded tel quel
    const raw = await req.text();

    // host réel (fallback localhost)
    const host =
      req.headers.get("x-forwarded-host") ||
      req.headers.get("host") ||
      "localhost:3001";
    const proto = host.includes("localhost") ? "http" : "https";

    const res = await fetch(`${proto}://${host}/api/notification`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: raw,
    });

    // Sogecommerce veut juste 200 OK
    const txt = await res.text();
    console.log("✅ Proxy notify → notification:", res.status, txt.slice(0, 200));
    return new Response("OK", { status: 200 });
  } catch (e) {
    console.error("❌ /api/notify proxy error:", e);
    return new Response("ERR", { status: 500 });
  }
}
