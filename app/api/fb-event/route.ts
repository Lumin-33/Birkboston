// Lumin33-v2/app/api/fb-event/route.ts
import { NextRequest, NextResponse } from "next/server";
import { callCentralApi } from "@/lib/goarena-api";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    // On lit le body une fois pour le réutiliser tel quel
    const bodyText = await req.text();

    // On prépare les headers à forward vers l’API centrale
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    // On forward les infos utiles pour CAPI (cookies, IP, UA, host, referer)
    const forwardHeaders = [
      "cookie",
      "user-agent",
      "x-forwarded-for",
      "x-forwarded-host",
      "referer",
      "host",
    ] as const;

    for (const h of forwardHeaders) {
      const v = req.headers.get(h);
      if (v) headers[h] = v;
    }

    const { status, body } = await callCentralApi("/api/fb-event", {
      method: "POST",
      headers,
      body: bodyText,
    });

    return NextResponse.json(body ?? {}, { status });
  } catch (error: any) {
    console.error("[fb-event proxy] error", error);
    return NextResponse.json(
      { ok: false, error: error?.message || "Proxy error" },
      { status: 500 }
    );
  }
}
