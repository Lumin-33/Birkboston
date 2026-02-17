// lib/email/templates/order-confirmation-eticket.ts
import { DELIVERY_INFO_HTML } from "@/lib/orders/copy";

/* =====================================================================================
 * Confirmation de commande + E-tickets — version "Merci-like"
 * - Bloc Événement (artiste / date / lieu) + seatmap
 * - Détails billets (labels humanisés + type Placement libre / Assis / Fosse…)
 * - Groupement par séance si `sessionLabel` est présent
 * - CTA de téléchargement si `trackingUrl` fourni
 * - Styles inline uniquement (meilleure délivrabilité)
 * ===================================================================================== */

export type TextLine = {
  label: string;
  unitPrice: number; // en euros
  qty: number;
  sessionLabel?: string;
};

export function buildOrderTrackingUrl(opts: {
  publicUrl: string;
  orderId: string;
  orderKey: string;
  locale?: string;
}) {
  const loc = (opts.locale || "fr").replace(/[^a-zA-Z-]/g, "") || "fr";
  return `${opts.publicUrl}/${loc}/freshmode/billing?order=${encodeURIComponent(
    opts.orderId
  )}&key=${encodeURIComponent(opts.orderKey)}`;
}

/* ---------- Helpers (email) ---------- */
function fmtEUR(n: number) {
  try {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(n || 0));
  } catch {
    return `${(Number(n || 0)).toFixed(2)} €`;
  }
}
function escapeHtml(s: string) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
function escapeAttr(s: string) {
  return escapeHtml(s).replace(/'/g, "&#39;");
}

/* ---------- Labels / types (cohérent Cart / ThankYou) ---------- */
function humanizeLabel(raw?: string) {
  const s = (raw || "").trim();
  if (!s) return "";
  const up = s.toUpperCase();
  if (up.startsWith("CATEGORIE")) return s.replace(/^CATEGORIE/i, "Catégorie");
  if (up === "FOSSE") return "Fosse";
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function detectCategoryType(raw?: string): string | undefined {
  const s = String(raw || "").toLowerCase();
  if (!s) return undefined;
  if (/\bplacement\s*libre\b/.test(s)) return "Placement libre";
  if (/\b(debout|fosse)\b/.test(s)) return "Debout / Fosse";
  if (/\bassis\b/.test(s) && (/\bnum(é|e)rot(é|e)\b/.test(s) || /\bsi(e|è)ge\b/.test(s) || /\brang\b/.test(s)))
    return "Assis numéroté";
  if (/\bassis\b/.test(s)) return "Assis";
  if (/\b(carr(é|e)\s*or|gold|vip)\b/.test(s)) return "Zone premium";
  if (/\bcat(é|e)gorie\b/.test(s)) return "Catégorie";
  return undefined;
}

/* ---------- Groupement par séance (optionnel) ---------- */
type EmailBlock = { sessionLabel?: string; lines: TextLine[]; subtotal: number };
function groupBySession(lines: TextLine[]): EmailBlock[] {
  const hasSession = (lines || []).some((l) => (l.sessionLabel || "").trim().length > 0);
  if (!hasSession) {
    const subtotal = (lines || []).reduce((n, l) => n + l.unitPrice * (l.qty || 0), 0);
    return [{ sessionLabel: undefined, lines: lines || [], subtotal }];
  }
  const map = new Map<string, EmailBlock>();
  for (const l of lines || []) {
    const key = (l.sessionLabel || "Séance").trim();
    if (!map.has(key)) map.set(key, { sessionLabel: key, lines: [], subtotal: 0 });
    const b = map.get(key)!;
    b.lines.push(l);
    b.subtotal += l.unitPrice * (l.qty || 0);
  }
  return Array.from(map.values());
}

/* ---------- Options ---------- */
export type RenderEticketEmailOpts = {
  publicUrl: string;
  orderId: string;                // ID humain affiché (ex: tm-artist--xxxx)
  customerName: string;
  shopName: string;
  shopDomain: string;
  lines: TextLine[];              // prix en euros
  totalAmount: number;            // en euros

  // Suivi
  locale?: string;
  orderKey?: string;
  trackingUrl?: string;

  // Événement (⚠️ ne jamais mettre la ville client ici)
  artist?: string;
  dateText?: string;
  venue?: string;
  seatmapUrl?: string | null;     // URL absolue

  // Client
  toEmail?: string;
  customerEmail?: string;
  customerPhone?: string;
  billingAddress?: string;
  zip?: string;
  cityText?: string;
  country?: string;

  // Paiement / statut
  orderStatus?: "paid" | "pending" | "failed" | string;
  paymentMethodLabel?: string;

  // Assurance
  hasInsurance?: boolean;
  insuranceAmount?: number;

  // Marque
  faqUrl?: string;
  logoUrl?: string;

  // Délais / promesse (si vide → on n'affiche rien)
  deliveryInfoHtml?: string;
};

export function renderOrderConfirmationEticketEmail(opts: RenderEticketEmailOpts) {
  const {
    publicUrl,
    orderId,
    customerName,
    shopName,
    shopDomain,
    lines = [],
    totalAmount = 0,

    locale = "fr",
    trackingUrl, // ✅ on l’UTILISE désormais

    artist,
    dateText,
    venue,
    seatmapUrl,

    toEmail,
    customerEmail,
    customerPhone,
    billingAddress,
    zip,
    cityText,
    country,

    orderStatus = "paid",
    paymentMethodLabel,

    hasInsurance,
    insuranceAmount,

    faqUrl = `${publicUrl}/fr/faq`,
    logoUrl = `${publicUrl}/logo-acces-concert.svg` || `https://www.acces-concert.fr/logo-acces-concert.svg`,

    deliveryInfoHtml = DELIVERY_INFO_HTML,
  } = opts;

  const statusBadge =
    String(orderStatus).toLowerCase() === "paid"
      ? { bg: "#dcfce7", fg: "#166534", label: "Payé" }
      : String(orderStatus).toLowerCase() === "pending"
        ? { bg: "#fef9c3", fg: "#854d0e", label: "En attente" }
        : String(orderStatus).toLowerCase() === "failed"
          ? { bg: "#fee2e2", fg: "#991b1b", label: "Échoué" }
          : { bg: "#e5e7eb", fg: "#111827", label: String(orderStatus) || "—" };

  /* ---------- Événement (titre + seatmap) ---------- */
  const safeArtist = (artist && artist.trim()) || "";
  const safeDate = (dateText && dateText.trim()) || "";
  const safeVenue = (venue && venue.trim()) || "";
  const hasEventInfo = !!(safeArtist || safeDate || safeVenue || seatmapUrl);

  const eventBlock = hasEventInfo
    ? `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;border:1px solid #e2e8f0;border-radius:12px;">
        <tr>
          <td style="padding:12px 16px;background:#f8fafc;border-bottom:1px solid #e2e8f0;">
            <div style="font-weight:700;color:#0f172a;font-size:14px;">Détails de l’événement</div>
          </td>
        </tr>
        <tr>
          <td style="padding:14px 16px;">
            <div style="font-size:15px;color:#0f172a;line-height:1.7;word-break:break-word;">
              ${safeArtist ? `<div><b>Artiste :</b> ${escapeHtml(safeArtist)}</div>` : ""}
              ${safeDate ? `<div><b>Date :</b> ${escapeHtml(safeDate)}</div>` : ""}
              ${safeVenue ? `<div><b>Lieu :</b> ${escapeHtml(safeVenue)}</div>` : ""}
            </div>
            ${seatmapUrl
      ? `
                  <div style="margin-top:12px;">
                    <img
                      src="${escapeAttr(seatmapUrl)}"
                      alt="Plan de salle"
                      width="680"
                      style="display:block;border:1px solid #e2e8f0;border-radius:10px;max-width:100%;height:auto;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic;"
                    >
                  </div>`
      : ""
    }
          </td>
        </tr>
      </table>`
    : "";

  /* ---------- Lignes (groupées par séance si possible) ---------- */
  const blocks = groupBySession(lines);
  const blockHtml = blocks
    .map((b) => {
      const qtyForBlock = (b.lines || []).reduce((n, l) => n + (l.qty || 0), 0);
      const rows = (b.lines || [])
        .map((l) => {
          const nice = humanizeLabel(l.label);
          const type = detectCategoryType(l.label);
          return `
            <tr>
              <td style="padding:12px 0;border-bottom:1px solid #e2e8f0;">
                <div style="color:#0f172a;font-size:15px;line-height:1.6;word-break:break-word;">
                  <b>${escapeHtml(nice || l.label)}</b>
                </div>
                ${type ? `<div style="margin-top:2px;font-size:12px;color:#475569;">${escapeHtml(type)}</div>` : ""}
                <div style="margin-top:6px;font-size:13px;color:#334155;">
                  <span style="display:inline-block;min-width:70px;"><b>Prix :</b> ${escapeHtml(fmtEUR(l.unitPrice))}</span>
                  <span style="display:inline-block;min-width:70px;margin-left:12px;"><b>Qté :</b> ${Number(l.qty || 0)}</span>
                  <span style="display:inline-block;margin-left:12px;"><b>Total :</b> ${escapeHtml(fmtEUR(l.unitPrice * (l.qty || 0)))}</span>
                </div>
              </td>
            </tr>`;
        })
        .join("");

      const header =
        b.sessionLabel || qtyForBlock > 0
          ? `
        <tr>
          <td style="padding:8px 12px;background:#f8fafc;border-bottom:1px solid #e2e8f0;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;">
              <span style="font-weight:700;color:#334155;">${escapeHtml(b.sessionLabel || "Séance")}</span>
              <span style="font-weight:800;color:#2b78ff;text-transform:uppercase;">${qtyForBlock} ${qtyForBlock > 1 ? "PLACES" : "PLACE"}</span>
            </div>
          </td>
        </tr>`
          : "";

      const subtotal = `
        <tr>
          <td style="padding:10px 12px;background:#f9fafb;border-top:1px dashed #e2e8f0;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="font-size:12px;color:#64748b;">Sous-total séance</td>
                <td align="right" style="font-size:14px;font-weight:700;color:#0f172a;">${escapeHtml(fmtEUR(b.subtotal))}</td>
              </tr>
            </table>
          </td>
        </tr>`;

      return `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;border:1px solid #e2e8f0;border-radius:10px;">
          ${header}
          <tr>
            <td style="padding:0 12px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                ${rows}
              </table>
            </td>
          </tr>
          ${subtotal}
        </table>`;
    })
    .join("");

  // Assurance (affiché une seule fois, hors groupements)
  const insuranceHtml =
    hasInsurance && typeof insuranceAmount === "number"
      ? `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;border:1px solid #e2e8f0;border-radius:10px;">
          <tr>
            <td style="padding:12px;background:#f8fafc;border-bottom:1px solid #e2e8f0;">
              <div style="font-weight:700;color:#0f172a;font-size:14px;">Assurance annulation billetterie</div>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 16px;">
              <div style="color:#0f172a;font-size:15px;line-height:1.6;word-break:break-word;">
                <b>Allianz Assistance</b>
              </div>
              <div style="margin-top:6px;font-size:13px;color:#334155;">
                <span style="display:inline-block;min-width:70px;"><b>Prix :</b> ${escapeHtml(fmtEUR(insuranceAmount))}</span>
                <span style="display:inline-block;min-width:70px;margin-left:12px;"><b>Qté :</b> 1</span>
                <span style="display:inline-block;margin-left:12px;"><b>Total :</b> ${escapeHtml(fmtEUR(insuranceAmount))}</span>
              </div>
            </td>
          </tr>
        </table>`
      : "";

  /* ---------- Bloc client ---------- */
  const customerLines: string[] = [];
  customerLines.push(`<div><b>Nom :</b> ${escapeHtml(customerName || "Client")}</div>`);
  if (customerEmail) customerLines.push(`<div><b>Email :</b> ${escapeHtml(customerEmail)}</div>`);
  if (customerPhone) customerLines.push(`<div><b>Téléphone :</b> ${escapeHtml(customerPhone)}</div>`);

  const addressParts = [billingAddress, [zip, cityText].filter(Boolean).join(" "), country]
    .filter(Boolean)
    .join("\n");
  const addrHtml = addressParts
    ? `<div><b>Adresse :</b><br/>${escapeHtml(addressParts).replace(/\n/g, "<br/>")}</div>`
    : "";

  const statusBadgeHtml = `<span style="display:inline-block;padding:3px 10px;border-radius:999px;background:${statusBadge.bg};color:${statusBadge.fg};font-weight:700;font-size:12px;">${escapeHtml(
    statusBadge.label
  )}</span>`;

  const customerBlock = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;border:1px solid #e2e8f0;border-radius:12px;">
      <tr>
        <td style="padding:12px 16px;background:#f8fafc;border-bottom:1px solid #e2e8f0;">
          <div style="font-weight:700;color:#0f172a;font-size:14px;">Informations client</div>
        </td>
      </tr>
      <tr>
        <td style="padding:14px 16px;">
          <div style="font-size:15px;color:#0f172a;line-height:1.7;word-break:break-word;">
            ${customerLines.join("")}
            ${addrHtml ? `<div style="margin-top:10px;">${addrHtml}</div>` : ""}
            <div style="margin-top:10px;">
              <div><b>Commande :</b> #${escapeHtml(orderId)}</div>
              <div><b>Statut :</b> ${statusBadgeHtml}</div>
              ${paymentMethodLabel ? `<div><b>Paiement :</b> ${escapeHtml(paymentMethodLabel)}</div>` : ""}
            </div>
          </div>
        </td>
      </tr>
    </table>`;

  /* ---------- Bloc “promesse / info de livraison” (optionnel) ---------- */
  const trustBanner = deliveryInfoHtml && deliveryInfoHtml.trim()
    ? `
    <div style="margin-top:16px;padding:12px 14px;border-radius:12px;background:#fff8e1;border:1px solid #fde68a;color:#92400e;font-size:14px;line-height:1.7;word-break:break-word;">
      ${deliveryInfoHtml}
    </div>`
    : ""; // si vide → rien n'est affiché

  /* ---------- Total commande ---------- */
  const orderTotal = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;border:1px solid #e2e8f0;border-radius:12px;">
      <tr>
        <td style="padding:12px 16px;background:#f8fafc;border-bottom:1px solid #e2e8f0;">
          <div style="font-weight:700;color:#0f172a;font-size:14px;">Total de la commande</div>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td align="right" style="font-size:15px;color:#0f172a;"><b>Total</b></td>
              <td align="right" style="width:1%;white-space:nowrap;font-size:16px;font-weight:800;color:#0f172a;padding-left:12px;">${escapeHtml(
    fmtEUR(totalAmount)
  )}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`;

  // Ancien message “pas encore disponibles” → on ne l’affiche QUE s’il n’y a pas de lien.
  const trackingNotice = `
    <div style="margin:14px 0 6px;padding:10px 12px;border-radius:10px;background:#eef2ff;border:1px solid #c7d2fe;color:#3730a3;font-size:13px;line-height:1.7;">
      Vos e-tickets ne sont pas encore disponibles. Vous recevrez un e-mail avec le lien d’accès dès qu’ils seront prêts.
    </div>`;

  // ✅ Nouveau CTA “Télécharger mes billets” (visible si trackingUrl fourni)
  const downloadCta = trackingUrl
    ? `
    <div style="margin:14px 0 6px;padding:14px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;">
      <div style="font-size:14px;line-height:1.7;margin-bottom:10px;">
        Vos e-tickets sont prêts. Cliquez ci-dessous pour y accéder :
      </div>
      <div>
        <a href="${escapeAttr(trackingUrl)}"
           style="display:inline-block;padding:12px 18px;border-radius:10px;font-weight:700;text-decoration:none;background:#059669;color:#ffffff">
           Télécharger mes billets
        </a>
      </div>
    </div>`
    : trackingNotice;

  const pixel =
    toEmail
      ? `<img src="${publicUrl}/api/email/open?orderId=${encodeURIComponent(
        orderId
      )}&email=${encodeURIComponent(toEmail)}" width="1" height="1" style="display:none" alt="">`
      : "";

  /* ---------- HTML ---------- */
  return `<!DOCTYPE html>
<html lang="${escapeAttr(locale || "fr")}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width">
  <title>Confirmation de commande #${escapeHtml(orderId)}</title>
  <style>
    @media only screen and (max-width: 480px) {
      .wrapper{ padding:16px 12px !important; }
      .container{ width:100% !important; }
    }
    .break { word-break: break-word !important; }
    img { border:0; outline:none; text-decoration:none; -ms-interpolation-mode:bicubic; }
  </style>
</head>
<body style="margin:0;background:#f6faf9;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6faf9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="container" style="max-width:720px;background:#ffffff;border-radius:14px;border:1px solid #e6f4f1;overflow:hidden;">
          <tr>
            <td class="wrapper" style="padding:22px 20px 20px 20px;">
              <!-- En-tête -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <img src="${escapeAttr(logoUrl || "")}" alt="${escapeAttr(
    shopName
  )}" height="40" style="display:block;opacity:.96;max-width:180px;height:auto;">
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:${statusBadge.bg};color:${statusBadge.fg};font-weight:700;font-size:12px;">${escapeHtml(
    statusBadge.label
  )}</span>
                  </td>
                </tr>
              </table>

              <!-- Titre + intro -->
              <h1 style="margin:16px 0 8px;font-size:22px;line-height:1.3;color:#0f172a;">Merci pour votre commande&nbsp;!</h1>
              <p class="break" style="margin:0 0 14px;color:#334155;font-size:15px;line-height:1.7;">
                Bonjour ${escapeHtml(customerName || "Client")},<br>
                Votre commande chez <b>${escapeHtml(shopName)}</b> (#${escapeHtml(orderId)}) a bien été <b>confirmée</b>.
              </p>

              ${downloadCta}
              ${eventBlock}
              ${trustBanner}
              ${blockHtml}
              ${insuranceHtml}
              ${orderTotal}
              ${customerBlock}

              <!-- Assistance -->
              <div style="margin-top:16px;padding:12px 14px;border-radius:12px;background:#f8fffd;border:1px solid #d9f7ed;color:#0f766e;font-size:14px;line-height:1.7;">
                Si vous ne voyez pas nos messages, vérifiez le dossier <b>Indésirables</b>.<br>
                Vous pouvez à tout moment retrouver vos billets via votre espace sur
                <a href="${escapeAttr(publicUrl)}" style="color:#0f766e;text-decoration:underline;">${escapeHtml(
    shopDomain
  )}</a>.
              </div>

              <p style="margin:16px 0 0;color:#64748b;font-size:12px;line-height:1.7;">
                Besoin d’aide&nbsp;? Consultez la <a href="${escapeAttr(
    faqUrl
  )}" style="color:#0f766e;text-decoration:underline;">FAQ</a> ou répondez directement à cet e-mail.
              </p>
            </td>
          </tr>

          <tr>
            <td style="background:#f8fafc;padding:14px 20px;color:#94a3b8;font-size:12px;line-height:1.6;text-align:center;">
              © ${new Date().getFullYear()} ${escapeHtml(shopName)} — Tous droits réservés.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
  ${pixel}
</body>
</html>`;
}
