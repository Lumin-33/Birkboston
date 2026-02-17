
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Webhook local (sur le shop)
 * Redirige les événements Stripe vers l’API centrale sur localhost:3000
 */
export async function POST(req: NextRequest) {
  const sig = req.headers.get("stripe-signature");
  if (!sig) return new Response("Missing stripe-signature", { status: 400 });

  const rawBody = await req.text();

  try {
    const centralApiUrl =
      process.env.GOARENAPASS_API_URL ||
      "http://localhost:3001"; // 👈 API centrale locale

    const headers = new Headers({
      "Content-Type": "text/plain",
      "stripe-signature": sig,
      "x-origin-shop": process.env.NEXT_PUBLIC_SHOP_NAME || "AccessConcert",
      "x-forwarded-for": req.headers.get("x-forwarded-for") || "",
      "x-api-key": process.env.GOARENAPASS_API_KEY!,
    });

    const resp = await fetch(`${centralApiUrl}/api/stripe/webhook`, {
      method: "POST",
      headers,
      body: rawBody,
    });

    console.log(
      `[Webhook Forwarded → ${centralApiUrl}] ${resp.status} (${process.env.NEXT_PUBLIC_SHOP_NAME})`
    );

    const text = await resp.text();
    return new Response(text, { status: resp.status });
  } catch (err: any) {
    console.error(`[Webhook Forward Error]`, err?.message);
    return new Response("Error forwarding webhook", { status: 500 });
  }
}

export async function GET() {
  return new Response("Stripe webhook proxy OK (shop)", { status: 200 });
}
