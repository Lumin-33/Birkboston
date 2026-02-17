// app/api/checkup/preview/[token]/route.ts
import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";
import {
  subjectCheckupCredit, // on ne l'utilise pas dans un header
  renderCheckupCreditCorporate,
  renderCheckupCreditFriendly,
} from "@/lib/email/templates/tm/checkup-credit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Variant = "corporate" | "friendly";

function getPublicBaseUrl(req: Request): string {
  const url = new URL(req.url);
  const forwardedHost = (req.headers.get("x-forwarded-host") || url.host).trim();
  const forwardedProto = (req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "")).trim();
  const isLocal = /^(localhost|127\.0\.0\.1|192\.168\.)/i.test(forwardedHost);
  const envBase = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || "";
  const computedBase = `${isLocal ? "http" : (forwardedProto || "https")}://${forwardedHost}`;
  return envBase || computedBase;
}

export async function GET(
  req: Request,
  ctx: { params: Promise<{ token: string }> } // ⬅️ params est async en Next 15
) {
  const { token: rawToken } = await ctx.params;        // ⬅️ await obligatoire
  const token = decodeURIComponent(rawToken || "");

  if (!token || token.length < 8) {
    return new NextResponse("Token manquant ou invalide.", { status: 400 });
  }

  const url = new URL(req.url);
  const variant = (url.searchParams.get("variant") || "corporate").toLowerCase() as Variant;
  const overrideFirstName = url.searchParams.get("firstName");
  const overrideDateISO   = url.searchParams.get("dateISO");
  const overrideAmount    = url.searchParams.get("amount");
  const overrideCurrency  = url.searchParams.get("currency");

  // 1) Récupère le lien
  const { data: link, error: linkErr } = await supabase
    .from("checkup_links" as any)
    .select("*")
    .eq("token", token)
    .maybeSingle();

  if (linkErr) {
    console.error("[checkup/preview] select checkup_links error:", linkErr);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
  if (!link) return NextResponse.json({ error: "TOKEN_UNKNOWN" }, { status: 404 });

  // 2) (facultatif) prénom + date
  let lead: any = null;
  if (link.lead_id) {
    const { data, error } = await supabase
      .from("checkout_leads" as any)
      .select("created_at, first_name, email")
      .eq("id", link.lead_id)
      .maybeSingle();
    if (error) console.warn("[checkup/preview] select checkout_leads error:", error);
    lead = data || null;
  }

  // 3) URL d’activation réelle
  const publicBase = getPublicBaseUrl(req);
  const checkupUrl = `${publicBase}/api/checkup/${encodeURIComponent(token)}`;

  // 4) Params template (overrides > DB)
  const params = {
    firstName: overrideFirstName ?? (lead?.first_name || null),
    dateISO: overrideDateISO ?? (lead?.created_at || null),
    amount: typeof overrideAmount === "string" ? overrideAmount : link.amount,
    currency: overrideCurrency || link.currency || "EUR",
    checkupUrl,
  };

  // 5) HTML (ne surtout pas mettre le sujet dans un header)
  const html =
    variant === "friendly"
      ? renderCheckupCreditFriendly(params)
      : renderCheckupCreditCorporate(params);

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8", // ✅ ASCII safe
    },
  });
}
