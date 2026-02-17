import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = {
  customer: { first_name?: string; last_name?: string; email: string };
  cart: { total: number; currency: string; items: Array<any> };
  meta?: Record<string, any>;
};

function readCreditCookie(req: Request) {
  const cookie = req.headers.get("cookie") || "";
  const m = cookie.split("; ").find(x => x.startsWith("tm_credit="))?.split("=")[1];
  if (!m) return null;
  try {
    const json = Buffer.from(m.replaceAll("-", "+").replaceAll("_", "/"), "base64").toString("utf8");
    return JSON.parse(json) as { token: string; amount: number; currency: string };
  } catch { return null; }
}

export async function POST(req: Request) {
  const credit = readCreditCookie(req);
  if (!credit) return NextResponse.json({ ok: false, error: "NO_CREDIT" }, { status: 400 });

  let body: Body;
  try { body = await req.json(); } catch { return NextResponse.json({ ok:false, error:"BAD_JSON" }, { status:400 }); }

  const total = Number(body?.cart?.total || 0);
  const currency = String(body?.cart?.currency || "EUR").toUpperCase();
  if (!Number.isFinite(total) || total < 0.01) {
    return NextResponse.json({ ok:false, error:"BAD_TOTAL" }, { status: 400 });
  }

  // 1) Vérifier le lien en base
  const { data: link, error } = await supabase
    .from("checkup_links" as any)
    .select("*")
    .eq("token", credit.token)
    .maybeSingle();

  if (error) {
    console.error("[zero-pay] select error", error);
    return NextResponse.json({ ok:false, error:"SERVER_ERROR" }, { status: 500 });
  }
  if (!link)    return NextResponse.json({ ok:false, error:"TOKEN_UNKNOWN" }, { status: 404 });
  if (link.used_at) return NextResponse.json({ ok:false, error:"ALREADY_USED" }, { status: 409 });

  const nowISO = new Date().toISOString();
  if (link.expires_at && link.expires_at <= nowISO) {
    return NextResponse.json({ ok:false, error:"LINK_EXPIRED" }, { status: 410 });
  }

  // 2) Vérifier la couverture du crédit
  if (String(link.currency || "EUR").toUpperCase() !== currency) {
    return NextResponse.json({ ok:false, error:"CURRENCY_MISMATCH" }, { status: 400 });
  }
  const creditAmount = Number(link.amount || 0);
  if (creditAmount + 1e-9 < total) {
    return NextResponse.json({ ok:false, error:"INSUFFICIENT_CREDIT", needed: +(total - creditAmount).toFixed(2) }, { status: 402 });
  }

  // 3) Marquer utilisé
  const { error: upErr } = await supabase
    .from("checkup_links" as any)
    .update({ used_at: new Date().toISOString() })
    .eq("id", link.id);

  if (upErr) {
    console.error("[zero-pay] update used_at error", upErr);
    return NextResponse.json({ ok:false, error:"SERVER_ERROR" }, { status: 500 });
  }

  // 4) Nettoyer le cookie + répondre (mets l’URL e-ticket réelle si tu l’as)
  const res = NextResponse.json({ ok: true, eticketUrl: `/${(body?.meta?.locale || "fr")}/orders/thank-you` });
  res.headers.append("Set-Cookie", "tm_credit=; Path=/; Max-Age=0; SameSite=Lax");
  return res;
}
