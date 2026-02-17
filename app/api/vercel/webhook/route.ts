import crypto from "crypto";

export const dynamic = "force-dynamic";

function verifySignature(body: string, signature: string | null) {
  const secret = process.env.VERCEL_WEBHOOK_SECRET;
  if (!secret || !signature) return false;

  const expected = crypto
    .createHmac("sha1", secret)
    .update(body)
    .digest("hex");

  return signature === expected;
}

export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-vercel-signature");

  if (!verifySignature(rawBody, signature)) {
    return new Response("Invalid signature", { status: 401 });
  }

  const event = JSON.parse(rawBody);

  // 👉 Ici tu peux :
  // - sauvegarder en DB (Supabase, Postgres…)
  // - pousser dans un canal pusher / Ably / etc.
  // - logger pour debug
  console.log("[VERCEL WEBHOOK]", event.type, event);

  return new Response("ok");
}
