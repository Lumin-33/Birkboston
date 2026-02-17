// lib/email/templates/tm/checkup-credit.ts

export type Params = {
  firstName?: string | null;
  dateISO?: string | null;   // date de paiement du lead
  amount?: number | string;  // en euros (ex: 157 ou "157.00")
  currency?: string;         // ex: "EUR"
  checkupUrl: string;        // https://www.acces-concert.fr/checkup/<token>
};

function formatCurrency(n: number, currency: string = "EUR"): string {
  const value = Number.isFinite(n) ? n : 0;
  try {
    return new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(value);
  } catch {
    // fallback très simple
    const fixed = Number.isFinite(value) ? value.toFixed(2) : "0.00";
    return `${fixed} ${currency}`;
  }
}

function formatDateFR(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("fr-FR", { year: "numeric", month: "long", day: "2-digit" });
}

export function subjectCheckupCredit(): string {
  return "Récupération de vos billets — acces-concert";
}

/** Version rassurante (corporate) */
export function renderCheckupCreditCorporate(p: Params): string {
  const name = (p.firstName || "").trim();
  const hello = name ? `Bonjour ${name},` : "Bonjour,";
  const dateTxt = formatDateFR(p.dateISO);

  const amountRaw =
    typeof p.amount === "string" ? Number(p.amount) : (p.amount ?? 0);
  const safeAmount = Number.isFinite(amountRaw) ? Number(amountRaw) : 0;
  const amountTxt = formatCurrency(safeAmount, p.currency || "EUR");

  return /* html */ `
<!doctype html>
<html lang="fr">
  <body style="margin:0;padding:0;background:#f6f7fb;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#111">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f7fb;padding:24px 0">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background:#fff;border-radius:12px;overflow:hidden;border:1px solid #eef0f4">
            <tr>
              <td style="padding:24px 28px">
                <div style="font-size:14px;color:#6b7280;margin-bottom:8px">acces-concert</div>
                <h1 style="margin:0 0 8px;font-size:22px;line-height:1.25">Récupération de vos billets</h1>
                <p style="margin:0 0 16px;font-size:16px;line-height:1.6">${hello}</p>
                <p style="margin:0 0 12px;font-size:15px;line-height:1.6">
                  Suite à un incident technique désormais résolu, votre paiement du ${dateTxt || "jour indiqué"} a bien été reconnu
                  mais les détails de vos billets n’ont pas été enregistrés correctement.
                </p>
                <p style="margin:0 0 12px;font-size:15px;line-height:1.6">
                  Nous avons crédité votre compte d’un montant de <strong>${amountTxt}</strong> : cliquez ci-dessous pour finaliser votre commande <strong>sans rien payer</strong>.
                </p>

                <p style="text-align:center;margin:24px 0 8px">
                  <a href="${p.checkupUrl}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:600">
                    Finaliser ma commande
                  </a>
                </p>
                <p style="margin:8px 0 16px;font-size:13px;line-height:1.6;color:#6b7280;text-align:center">
                  L’e-ticket est émis immédiatement après validation.
                </p>

                <p style="margin:16px 0 0;font-size:14px;line-height:1.6">
                  Désolé pour le contretemps, et merci pour votre confiance.<br/>
                  — Service Clients acces-concert
                </p>
              </td>
            </tr>
          </table>

          <p style="color:#9ca3af;font-size:12px;margin:12px 0 0">Si le bouton ne fonctionne pas, copiez ce lien :<br/>
            <a href="${p.checkupUrl}" style="color:#6b7280;word-break:break-all">${p.checkupUrl}</a>
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/** Version amicale (friendly) */
export function renderCheckupCreditFriendly(p: Params): string {
  const name = (p.firstName || "").trim();
  const hello = name ? `Salut ${name} 👋` : "Salut 👋";
  const dateTxt = formatDateFR(p.dateISO);

  const amountRaw =
    typeof p.amount === "string" ? Number(p.amount) : (p.amount ?? 0);
  const safeAmount = Number.isFinite(amountRaw) ? Number(amountRaw) : 0;
  const amountTxt = formatCurrency(safeAmount, p.currency || "EUR");

  return /* html */ `
<!doctype html>
<html lang="fr">
  <body style="margin:0;padding:0;background:#f8fafc;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#0f172a">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 0">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0">
            <tr>
              <td style="padding:28px 32px">
                <h1 style="margin:0 0 6px;font-size:22px">${hello}</h1>
                <p style="margin:0 0 14px;font-size:15px;line-height:1.6">
                  Petit souci technique chez nous le ${dateTxt || "jour indiqué"} 🙈. Ton paiement est bien passé,
                  mais on n’a pas gardé les détails des billets.
                </p>
                <p style="margin:0 0 14px;font-size:15px;line-height:1.6">
                  Du coup, on a crédité ton compte de <strong>${amountTxt}</strong>.
                  Tu peux récupérer tes billets en 1 clic — <strong>sans repayer</strong> :
                </p>

                <p style="text-align:center;margin:22px 0 10px">
                  <a href="${p.checkupUrl}" style="display:inline-block;background:#0f172a;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:700">
                    Récupérer mes billets
                  </a>
                </p>
                <p style="margin:8px 0 18px;font-size:13px;color:#475569;text-align:center">
                  Place garantie tout de suite, e-ticket envoyé direct ✅
                </p>

                <p style="margin:14px 0 0;font-size:14px">
                  Merci pour ta patience 💛<br/>L’équipe acces-concert
                </p>
              </td>
            </tr>
          </table>

          <p style="color:#94a3b8;font-size:12px;margin:12px 0 0">Lien direct :
            <a href="${p.checkupUrl}" style="color:#64748b;word-break:break-all">${p.checkupUrl}</a>
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
