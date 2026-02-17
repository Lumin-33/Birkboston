import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ---------- POST: consomme le lien et pose le cookie ----------
export async function POST(req: Request) {
  const { token } = await req.json().catch(() => ({}));
  if (!token || typeof token !== "string" || token.length < 8) {
    return NextResponse.json({ ok: false, error: "MISSING_TOKEN" }, { status: 400 });
  }

  const { data: link, error } = await supabase
    .from("checkup_links" as any)
    .select("*")
    .eq("token", token)
    .maybeSingle();

  if (error) return NextResponse.json({ ok: false, error: "SERVER_ERROR" }, { status: 500 });
  if (!link)  return NextResponse.json({ ok: false, error: "LINK_NOT_FOUND" }, { status: 404 });

  const now = Date.now();
  if (link.expires_at && new Date(link.expires_at).getTime() < now) {
    return NextResponse.json({ ok: false, error: "LINK_EXPIRED" }, { status: 410 });
  }
  if (link.used_at) {
    return NextResponse.json({ ok: false, error: "LINK_ALREADY_USED" }, { status: 409 });
  }

  // Marque comme utilisé
  const nowISO = new Date().toISOString();
  const { error: upErr } = await supabase
    .from("checkup_links" as any)
    .update({ used_at: nowISO })
    .eq("token", token);

  if (upErr) {
    return NextResponse.json({ ok: false, error: "MARK_USED_FAILED" }, { status: 500 });
  }

  // Place un cookie 'tm_credit' (30 min)
  const payload = {
    token: link.token,
    amount: Number(link.amount || 0),
    currency: String(link.currency || "EUR"),
  };
  const cookieVal = Buffer.from(JSON.stringify(payload)).toString("base64url");

  const res = NextResponse.json({
    ok: true,
    redirect: `/fr/acces-concert`, // cible par défaut (adapter si besoin)
  });
  res.cookies.set("tm_credit", cookieVal, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 30,
  });
  return res;
}

// ---------- GET: conserve ton endpoint JSON existant pour le checkout ----------
function safeArray<T = any[]>(v: any): T {
  if (Array.isArray(v)) return v as T;
  if (typeof v === "string") {
    try { return JSON.parse(v) as T; } catch {}
  }
  return ([] as unknown) as T;
}

type Line = { id: string; name: string; price: number; qty: number }; // price in CENTS
type Block = { sessionLabel: string; lines: Line[]; totalAmount: number };

export async function GET(req: Request) {
  const url = new URL(req.url);
  const tokenFromQuery = (url.searchParams.get("token") || "").trim();
  const cookie = req.headers.get("cookie") || "";
  const m = /tm_checkup_token=([^;]+)/.exec(cookie);
  const tokenFromCookie = m ? decodeURIComponent(m[1]) : "";
  const token = tokenFromQuery || tokenFromCookie;

  if (!token || token.length < 8) {
    return NextResponse.json({ ok: false, error: "TOKEN_INVALID" }, { status: 400 });
  }

  const { data: link, error: linkErr } = await supabase
    .from("checkup_links" as any)
    .select("email, amount, currency, lead_id, expires_at, used_at")
    .eq("token", token)
    .maybeSingle();

  if (linkErr) return NextResponse.json({ ok: false, error: "SERVER_ERROR" }, { status: 500 });
  if (!link) return NextResponse.json({ ok: false, error: "TOKEN_UNKNOWN" }, { status: 404 });
  if (link.used_at) return NextResponse.json({ ok: false, error: "LINK_ALREADY_USED" }, { status: 409 });
  if (link.expires_at && new Date(link.expires_at).getTime() <= Date.now()) {
    return NextResponse.json({ ok: false, error: "LINK_EXPIRED" }, { status: 410 });
  }

  let lead: any = null;
  if (link.lead_id) {
    const { data, error } = await supabase
      .from("checkout_leads" as any)
      .select("first_name,last_name,email,zip,city,country,products,created_at")
      .eq("id", link.lead_id)
      .maybeSingle();
    if (!error) lead = data;
  }

  const products = safeArray<any[]>(lead?.products || []);
  const bySession = new Map<string, Line[]>();
  for (const p of products) {
    const session = String(p?.session_label || "Séance");
    const qty = Number(p?.qty ?? p?.quantity ?? 1) || 1;
    const price_cents =
      typeof p?.price_cents === "number" ? p.price_cents :
      typeof p?.unit_price === "number" ? Math.round(p.unit_price * 100) :
      typeof p?.price === "number" ? Math.round((Number.isInteger(p.price) ? p.price : p.price * 100)) :
      0;

    const arr = bySession.get(session) || [];
    arr.push({ id: String(p?.id || "ticket"), name: String(p?.name || "Billet"), qty, price: price_cents });
    bySession.set(session, arr);
  }

  const blocks: Block[] = Array.from(bySession.entries()).map(([sessionLabel, lines]) => ({
    sessionLabel,
    lines,
    totalAmount: lines.reduce((s, l) => s + (Number(l.price) || 0) * (Number(l.qty) || 0), 0),
  }));

  const first = products[0] || {};
  const view = {
    holdId: null as string | null,
    event: {
      artist: String(first?.artist || ""),
      venueName: String(first?.venue || ""),
      city: String(first?.city || ""),
      image_url: first?.image_url ?? null,
    },
    when: String(first?.session_label || blocks[0]?.sessionLabel || ""),
    totalAmount: blocks.reduce((s, b) => s + (b.totalAmount || 0), 0),
    blocks,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
  };

  const payload = {
    ok: true,
    token,
    credit: { amount_cents: Math.round(Number(link.amount || 0) * 100), currency: link.currency || "EUR" },
    lead: {
      email: lead?.email ?? link.email ?? null,
      first_name: lead?.first_name ?? null,
      last_name: lead?.last_name ?? null,
      zip: lead?.zip ?? null,
      city: lead?.city ?? null,
      country: lead?.country ?? null,
      created_at: lead?.created_at ?? null,
    },
    view,
  };

  const res = NextResponse.json(payload);
  if (payload.lead.email) {
    res.cookies.set("tm_customer_email", encodeURIComponent(String(payload.lead.email).toLowerCase()), {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 365 * 24 * 60 * 60,
      secure: process.env.NODE_ENV === "production",
    });
  }
  return res;
}
