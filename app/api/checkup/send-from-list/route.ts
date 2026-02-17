// app/api/checkup/send-from-list/route.ts
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase.types";
import crypto from "node:crypto";
import { sendWithBrevo } from "@/lib/email/brevo";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001").replace(/\/$/, "");

function serviceSupabase() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

function linkFor(token: string) {
  // On garde /api/checkup/<token> si c’est ce que consomme votre flow
  return `${SITE_URL}/api/checkup/${encodeURIComponent(token)}`;
  // Si vous avez une page UI /checkup/<token>, remplacez par:
  // return `${SITE_URL}/checkup/${encodeURIComponent(token)}`;
}

// Essaie de retrouver un lead_id pour un email ; sinon génère un UUID (fallback safe).
// Essaie de retrouver un lead_id pour un email ; sinon génère un UUID (fallback safe).
async function resolveLeadId(
  supabase: ReturnType<typeof serviceSupabase>,
  email: string
): Promise<string> {
  // 1) Réutiliser un lead_id existant dans checkup_links
  const { data: prev, error: prevErr } = (await (supabase as any)
    .from("checkup_links")
    .select("lead_id")
    .eq("email", email)
    .order("created_at", { ascending: false })
    .maybeSingle()) as { data: { lead_id?: string | null } | null; error: any }; // <= typage explicite

  if (!prevErr && prev?.lead_id) {
    return prev.lead_id as string;
  }

  // 2) Optionnel : table leads (si elle existe)
  try {
    const { data: lead } = (await supabase
      .from("leads" as any)
      .select("id")
      .eq("email", email)
      .order("created_at", { ascending: false })
      .maybeSingle()) as { data: { id?: string | null } | null };
    if (lead?.id) return lead.id as string;
  } catch {/* ignore */}

  // 3) Fallback
  return crypto.randomUUID();
}


type Row = {
  lead_id?: string | null;
  email: string;
  token: string;
  amount: number | string;
  currency?: string;
  expires_at?: string | null;
  firstName?: string | null;
  dateISO?: string | null;
};

export async function POST(req: Request) {
  const supabase = serviceSupabase();
  const body = await req.json().catch(() => ({}));

  const rows: Row[] = Array.isArray(body?.rows) ? body.rows : [];
  const send = !!body?.send;
  const rotate = !!body?.rotate; // régénère un NOUVEAU token
  const defaultExpireDays = Number(body?.expires_in_days ?? 14);

  if (!rows.length) {
    return NextResponse.json({ ok: false, error: "EMPTY_ROWS" }, { status: 400 });
  }
  if (send && !process.env.BREVO_API_KEY) {
    return NextResponse.json({ ok: false, error: "BREVO_NOT_CONFIGURED" }, { status: 500 });
  }

  const payload = rows.map((r) => ({
    lead_id: r.lead_id ?? null,
    email: String(r.email || "").toLowerCase().trim(),
    token: String(r.token || "").trim(),
    amount: Number(r.amount) || 0,
    currency: r.currency || "EUR",
    expires_at: r.expires_at ? new Date(r.expires_at).toISOString() : null as string | null,
    firstName: r.firstName ?? null,
    dateISO: r.dateISO ?? null,
  }));

  const desiredExpire = (iso?: string | null) =>
    iso ?? new Date(Date.now() + defaultExpireDays * 86400 * 1000).toISOString();

  const results: Array<{ email: string; ok: boolean; error?: string; messageId?: string }> = [];
  const finalLinks: Array<{
    email: string; token: string; amount: number; currency: string;
    expires_at: string | null; firstName: string | null; dateISO: string | null; link: string;
  }> = [];
  const mailedTokens: string[] = [];

  // Pour chaque ligne, on garantit l’existence/validité du token (et du lead_id), en respectant la contrainte uq_one_open_link_per_lead
  for (const p0 of payload) {
    const p = { ...p0 };
    let activeToken = p.token;
    let activeExpire = desiredExpire(p.expires_at);

    // 1) Cherche une ligne existante par token
    const { data: existing, error: selErr } = await (supabase as any)
      .from("checkup_links")
      .select("id, lead_id, used_at, expires_at")
      .eq("token", activeToken)
      .maybeSingle();

    if (selErr) {
      return NextResponse.json({ ok: false, error: "SELECT_FAILED", detail: selErr.message }, { status: 500 });
    }

    if (rotate) {
      // 2) Rotation: nouveau token + reset used_at + mise à jour
      const newToken = crypto.randomBytes(32).toString("base64url");
      const newExpireISO = activeExpire;

      if (existing) {
        const { error: updErr } = await (supabase as any)
          .from("checkup_links")
          .update({
            token: newToken,
            email: p.email,
            amount: p.amount,
            currency: p.currency,
            expires_at: newExpireISO,
            used_at: null,
          } as any)
          .eq("id", existing.id);
        if (updErr) {
          return NextResponse.json({ ok: false, error: "UPDATE_FAILED", detail: updErr.message }, { status: 500 });
        }
      } else {
        // Pas trouvé par token : on doit créer une ligne neuve avec un lead_id
        const leadId = p.lead_id || await resolveLeadId(supabase, p.email);

        // Fermer les éventuels liens ouverts de ce lead (respect de uq_one_open_link_per_lead)
        const pastISO = new Date(Date.now() - 1000).toISOString();
        const nowISO = new Date().toISOString();
        const { error: closeErr } = await (supabase as any)
          .from("checkup_links")
          .update({ expires_at: pastISO, used_at: nowISO } as any)
          .eq("lead_id", leadId)
          .is("used_at", null);
        if (closeErr) {
          return NextResponse.json({ ok: false, error: "CLOSE_OTHERS_FAILED", detail: closeErr.message }, { status: 500 });
        }

        const { error: insErr } = await (supabase as any)
          .from("checkup_links")
          .insert([{
            lead_id: leadId,
            email: p.email,
            token: newToken,
            amount: p.amount,
            currency: p.currency,
            expires_at: newExpireISO,
            used_at: null,
          }] as any);
        if (insErr) {
          return NextResponse.json({ ok: false, error: "INSERT_FAILED", detail: insErr.message }, { status: 500 });
        }
      }

      activeToken = newToken;
      activeExpire = newExpireISO;
    } else {
      // 3) Pas de rotation : s'assurer que le token existe et est à jour
      if (existing) {
        const update: any = {
          email: p.email,
          amount: p.amount,
          currency: p.currency,
        };
        if (existing.used_at == null) update.expires_at = activeExpire;
        if (p.lead_id) update.lead_id = p.lead_id; // on peut forcer le lead si donné

        const { error: updErr } = await (supabase as any)
          .from("checkup_links")
          .update(update as any)
          .eq("id", existing.id);
        if (updErr) {
          return NextResponse.json({ ok: false, error: "UPDATE_FAILED", detail: updErr.message }, { status: 500 });
        }
      } else {
        // Créer le token + lead_id si inconnu
        const leadId = p.lead_id || await resolveLeadId(supabase, p.email);

        const pastISO = new Date(Date.now() - 1000).toISOString();
        const nowISO = new Date().toISOString();
        const { error: closeErr } = await (supabase as any)
          .from("checkup_links")
          .update({ expires_at: pastISO, used_at: nowISO } as any)
          .eq("lead_id", leadId)
          .is("used_at", null);
        if (closeErr) {
          return NextResponse.json({ ok: false, error: "CLOSE_OTHERS_FAILED", detail: closeErr.message }, { status: 500 });
        }

        const { error: insErr } = await (supabase as any)
          .from("checkup_links")
          .insert([{
            lead_id: leadId,
            email: p.email,
            token: activeToken,
            amount: p.amount,
            currency: p.currency,
            expires_at: activeExpire,
            used_at: null,
          }] as any);
        if (insErr) {
          return NextResponse.json({ ok: false, error: "INSERT_FAILED", detail: insErr.message }, { status: 500 });
        }
      }
    }

    finalLinks.push({
      email: p.email,
      token: activeToken,
      amount: p.amount,
      currency: p.currency,
      expires_at: activeExpire,
      firstName: p.firstName ?? null,
      dateISO: p.dateISO ?? null,
      link: linkFor(activeToken),
    });
  }

  // DRY-RUN
  if (!send) {
    return NextResponse.json({
      ok: true,
      sent: false,
      note: "dry-run: aucune écriture d’email",
      links: finalLinks,
    });
  }

  // ENVOI (avec texte explicite pour Brevo + fallback dans sendWithBrevo)
  for (const p of finalLinks) {
    const subject = "Récupération de vos billets — AccesConcert";
    const amountTxt = new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: p.currency || "EUR",
    }).format(p.amount || 0);
    const expTxt = p.expires_at ? new Date(p.expires_at).toLocaleDateString("fr-FR") : "";

    const text =
`Bonjour,

Suite à un incident technique désormais résolu, votre paiement a bien été reconnu mais les détails de vos billets n’ont pas été enregistrés correctement.

Nous avons crédité votre compte d’un montant de ${amountTxt}. Finalisez votre commande sans rien payer.

Lien : ${p.link}
${expTxt ? `Lien valable jusqu’au ${expTxt}.\n` : ""}

Désolé pour le contretemps, et merci pour votre confiance.
— Service Clients AccesConcert`;

    const html = `
<!doctype html><html lang="fr"><body style="margin:0;padding:0;background:#f6f7fb;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#111">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f7fb;padding:24px 0">
    <tr><td align="center">
      <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background:#fff;border-radius:12px;overflow:hidden;border:1px solid #eef0f4">
        <tr><td style="padding:24px 28px">
          <div style="font-size:14px;color:#6b7280;margin-bottom:8px">AccesConcert</div>
          <h1 style="margin:0 0 8px;font-size:22px;line-height:1.25">Récupération de vos billets</h1>
          <p style="margin:0 0 12px;font-size:15px;line-height:1.6">
            Suite à un incident technique désormais résolu, votre paiement a bien été reconnu
            mais les détails de vos billets n’ont pas été enregistrés correctement.
          </p>
          <p style="margin:0 0 12px;font-size:15px;line-height:1.6">
            Nous avons crédité votre compte d’un montant de <strong>${amountTxt}</strong>.
            Cliquez ci-dessous pour finaliser votre commande <strong>sans rien payer</strong>.
          </p>
          <p style="text-align:center;margin:24px 0 8px">
            <a href="${p.link}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:600">
              Finaliser ma commande
            </a>
          </p>
          <p style="margin:8px 0 16px;font-size:13px;color:#6b7280;text-align:center">
            Lien valable jusqu’au ${expTxt || "bientôt"}.
          </p>
          <p style="margin:16px 0 0;font-size:14px;line-height:1.6">
            Désolé pour le contretemps, et merci pour votre confiance.<br>— Service Clients AccesConcert
          </p>
        </td></tr>
      </table>
      <p style="color:#9ca3af;font-size:12px;margin:12px 0 0">Si le bouton ne fonctionne pas :<br>
        <a href="${p.link}" style="color:#6b7280;word-break:break-all">${p.link}</a>
      </p>
    </td></tr>
  </table>
</body></html>`.trim();

    try {
      const id = await sendWithBrevo(p.email, subject, html, { tag: "checkup-links", text });
      results.push({ email: p.email, ok: true, messageId: id });
      mailedTokens.push(p.token);
    } catch (e: any) {
      results.push({ email: p.email, ok: false, error: e?.message || "SEND_FAILED" });
    }
  }

  // Marquer emailed_at pour les tokens effectivement envoyés
  if (mailedTokens.length) {
    const nowISO = new Date().toISOString();
    const { error: markErr } = await (supabase as any)
      .from("checkup_links")
      .update({ emailed_at: nowISO })
      .in("token", mailedTokens);
    if (markErr) {
      return NextResponse.json(
        { ok: false, error: "MARK_EMAILED_FAILED", detail: markErr.message, results, links: finalLinks },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ ok: true, sent: true, links: finalLinks, results });
}
