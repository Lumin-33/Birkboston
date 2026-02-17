// app/api/checkup/send-batch/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { subjectCheckupCredit, renderCheckupCreditCorporate, renderCheckupCreditFriendly } from "@/lib/email/templates/tm/checkup-credit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function svc() {
  return createClient<any>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

function computePublicBase(req: Request) {
  const url = new URL(req.url);
  const forwardedHost = url.searchParams.get("host") || process.env.NEXT_PUBLIC_SITE_URL || url.origin;
  return forwardedHost.replace(/\/+$/, "");
}

type Body = {
  // mode unitaire (envoie pour un token précis)
  token?: string;
  // mode batch (par défaut)
  variant?: "corporate" | "friendly";
  limit?: number;         // ex: 200
  dry_run?: boolean;      // ne pas envoyer, juste prévisualiser
};

export async function POST(req: Request) {
  const supa = svc();
  const {
    token,
    variant = "corporate",
    limit = 200,
    dry_run = false,
  } = (await req.json().catch(() => ({}))) as Body;

  const base = computePublicBase(req);

  // 1) Sélection des liens à traiter
  let links: any[] = [];

  if (token) {
    const { data, error } = await supa
      .from("checkup_links")
      .select("id,lead_id,email,token,amount,currency,expires_at,used_at,emailed_at,created_at")
      .eq("token", token)
      .maybeSingle();
    if (error) return NextResponse.json({ error: "LINK_SELECT_FAILED", details: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: "LINK_NOT_FOUND" }, { status: 404 });
    links = [data];
  } else {
    const { data, error } = await supa
      .from("checkup_links")
      .select("id,lead_id,email,token,amount,currency,expires_at,used_at,emailed_at,created_at")
      .is("used_at", null)
      .is("emailed_at", null)
      .gt("expires_at", new Date().toISOString()) // pas expiré
      .order("created_at", { ascending: true })
      .limit(Math.max(1, Math.min(1000, limit)));
    if (error) return NextResponse.json({ error: "LINKS_SELECT_FAILED", details: error.message }, { status: 500 });
    links = data || [];
  }

  if (!links.length) {
    return NextResponse.json({ ok: true, processed: 0, sent: 0, message: "Aucun lien à envoyer." });
  }

  // 2) Prépare et (optionnel) envoie
  const subject = subjectCheckupCredit();
  const results: any[] = [];
  const nowIso = new Date().toISOString();

  for (const link of links) {
    // enrichissement depuis checkout_leads (prénom + date paiement)
    let firstName: string | null = null;
    let paymentDateISO: string | null = null;
    if (link.lead_id) {
      const { data: lead } = await supa
        .from("checkout_leads" as any)
        .select("first_name, created_at")
        .eq("id", link.lead_id)
        .maybeSingle();
      firstName = lead?.first_name ?? null;
      paymentDateISO = lead?.created_at ?? null;
    }

    const checkupUrl = `${base}/checkup/${link.token}`;
    const html =
      variant === "friendly"
        ? renderCheckupCreditFriendly({
            firstName,
            dateISO: paymentDateISO,
            amount: Number(link.amount || 0),
            currency: link.currency || "EUR",
            checkupUrl,
          })
        : renderCheckupCreditCorporate({
            firstName,
            dateISO: paymentDateISO,
            amount: Number(link.amount || 0),
            currency: link.currency || "EUR",
            checkupUrl,
          });

    let sent = false;
    let errorMsg: string | null = null;

    if (!dry_run) {
      // envoi via ton endpoint interne (déjà utilisé dans le webhook)
      const sendEmailUrl = `${base}/api/send-email`;
      const headers: any = { "Content-Type": "application/json", "x-shop": "acces-concert.fr" };
      if (process.env.SEND_EMAIL_SECRET) headers['x-send-email-secret'] = process.env.SEND_EMAIL_SECRET;
      if (process.env.SEND_EMAIL_JWT_TOKEN) headers['Authorization'] = `Bearer ${process.env.SEND_EMAIL_JWT_TOKEN}`;

      const res = await fetch(sendEmailUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({
          to: link.email,
          subject,
          htmlContent: html,
          sender: {
            email: process.env.BREVO_SENDER_EMAIL || "emailservices@acces-concert.fr",
            name: process.env.BREVO_SENDER_NAME || "AccesConcert",
          },
        }),
        cache: "no-store",
      });

      if (res.ok) {
        sent = true;
        // marque emailed_at pour éviter tout renvoi
        await supa
          .from("checkup_links")
          .update({ emailed_at: nowIso } as any)
          .eq("id", link.id);
      } else {
        errorMsg = await res.text().catch(() => `HTTP_${res.status}`);
      }
    }

    results.push({
      link_id: link.id,
      email: link.email,
      checkupUrl,
      sent,
      error: errorMsg,
    });
  }

  const summary = {
    ok: true,
    processed: results.length,
    sent: results.filter(r => r.sent).length,
    failed: results.filter(r => !r.sent && !dry_run).length,
    dry_run,
    variant,
    results,
  };

  return NextResponse.json(summary);
}
