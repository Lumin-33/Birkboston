// app/api/checkup/send/[token]/route.ts
import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";
import {
  subjectCheckupCredit,
  renderCheckupCreditCorporate,
  renderCheckupCreditFriendly,
} from "@/lib/email/templates/tm/checkup-credit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Variant = "corporate" | "friendly";

function getPublicBaseUrl(req: Request): string {
  const url = new URL(req.url);
  const forwardedHost = (req.headers.get("x-forwarded-host") || url.host).trim();
  const forwardedProto =
    (req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "")).trim();
  const isLocal = /^(localhost|127\.0\.0\.1|192\.168\.)/i.test(forwardedHost);
  const envBase = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || "";
  const computedBase = `${isLocal ? "http" : forwardedProto || "https"}://${forwardedHost}`;
  return envBase || computedBase;
}

export async function POST(
  req: Request,
  { params: routeParams }: { params: { token: string } }
) {
  const { token } = routeParams;
  if (!token || token.length < 8) {
    return NextResponse.json({ error: "TOKEN_INVALID" }, { status: 400 });
  }

  const url = new URL(req.url);
  const variant = (url.searchParams.get("variant") || "corporate").toLowerCase() as Variant;
  const overrideFirstName = url.searchParams.get("firstName");
  const overrideDateISO   = url.searchParams.get("dateISO");
  const overrideAmount    = url.searchParams.get("amount");
  const overrideCurrency  = url.searchParams.get("currency");
  const toOverride        = url.searchParams.get("to");     // destinataire de test
  const dry               = url.searchParams.get("dry") || url.searchParams.get("dryRun");
  const isDryRun          = dry === "1" || /^true$/i.test(String(dry || ""));

  // 1) Récupère le lien & garde-fous (existe, non expiré, pas utilisé)
  const { data: link, error: linkErr } = await supabase
    .from("checkup_links" as any)
    .select("*")
    .eq("token", token)
    .maybeSingle();

  if (linkErr) {
    console.error("[checkup/send] select checkup_links error:", linkErr);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
  if (!link) return NextResponse.json({ error: "TOKEN_UNKNOWN" }, { status: 404 });

  const nowISO = new Date().toISOString();
  if (link.used_at) return NextResponse.json({ error: "LINK_ALREADY_USED" }, { status: 409 });
  if (link.expires_at && link.expires_at <= nowISO) {
    return NextResponse.json({ error: "LINK_EXPIRED" }, { status: 410 });
  }

  // 2) Récupère le lead pour la date et le prénom (facultatif)
  let lead: any = null;
  if (link.lead_id) {
    const { data, error } = await supabase
      .from("checkout_leads" as any)
      .select("created_at, first_name, email")
      .eq("id", link.lead_id)
      .maybeSingle();
    if (error) console.warn("[checkup/send] select checkout_leads error:", error);
    lead = data || null;
  }

  // 3) Construit l’URL d’activation réelle
  const publicBase = getPublicBaseUrl(req);
  // NB: si tu as une page publique /checkup/[token], remplace "/api/checkup" par "/checkup"
  const checkupUrl = `${publicBase}/api/checkup/${encodeURIComponent(token)}`;

  // 4) Prépare les paramètres pour le template (overrides en priorité)
  const templateParams = {
    firstName: overrideFirstName ?? (lead?.first_name || null),
    dateISO: overrideDateISO ?? (lead?.created_at || null),
    amount: typeof overrideAmount === "string" ? overrideAmount : link.amount,
    currency: overrideCurrency || link.currency || "EUR",
    checkupUrl,
  };

  // 5) Rend le HTML selon la variante
  const html =
    variant === "friendly"
      ? renderCheckupCreditFriendly(templateParams)
      : renderCheckupCreditCorporate(templateParams);

  const subject = subjectCheckupCredit();
  const to = (toOverride || link.email || "").trim().toLowerCase();
  if (!to) return NextResponse.json({ error: "RECIPIENT_MISSING" }, { status: 400 });

  // 6) DRY-RUN → ne rien envoyer, juste retour d’info et URL preview
  const previewUrl = `${publicBase}/api/checkup/preview/${encodeURIComponent(token)}?variant=${variant}`;
  if (isDryRun) {
    return NextResponse.json({
      ok: true,
      dryRun: true,
      to,
      subject,
      previewUrl,
      token,
      amount: templateParams.amount,
      currency: templateParams.currency,
      checkupUrl,
    });
  }

  // 7) Envoi réel via ton endpoint /api/send-email
  const sendEmailUrl = new URL("/api/send-email", publicBase).toString();
  const res = await fetch(sendEmailUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-shop": "acces-concert.fr",
    },
    body: JSON.stringify({
      to,
      subject,
      htmlContent: html,
      sender: {
        email: process.env.BREVO_SENDER_EMAIL || "emailservices@acces-concert.fr",
        name: process.env.BREVO_SENDER_NAME || "AccesConcert",
      },
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    console.error("❌ /api/send-email FAILED:", res.status, txt);
    return NextResponse.json(
      { error: "SEND_FAILED", status: res.status, details: txt },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    sent: true,
    to,
    subject,
    previewUrl,
    token,
  });
}
