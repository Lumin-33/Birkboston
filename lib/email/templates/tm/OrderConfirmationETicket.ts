import { TMEmailLayout } from "./TMEmailLayout";
import { TMEmailFooter } from "./TMEmailFooter";

export type OrderLine = {
  eventName: string;
  date?: string;
  venue?: string;
  section?: string;
  row?: string;
  seat?: string;
  ticketType?: string;
  holderName?: string;
  qrUrl?: string;
  qty?: number;
  price?: number;
};

export type OrderConfirmationETicketOpts = {
  publicUrl: string;
  accountUrl: string;
  downloadUrl: string;
  supportUrl: string;
  orderId: string;
  customerName?: string;
  customerEmail?: string;
  totalAmount: number;
  lines: OrderLine[];
  previewText?: string;
  trackingPixelUrl?: string;

  // ✅ NOUVEAU : Assurance
  hasInsurance?: boolean;               // passe à true si la ligne "insurance" était dans le panier
  insuranceLabel?: string;              // ex: "Assurance annulation billetterie"
  insuranceProvider?: string;           // ex: "Allianz"
};

export function renderOrderConfirmationETicketEmail(o: OrderConfirmationETicketOpts) {
  const header = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="padding:24px;text-align:center;">
          <img src="${o.publicUrl}/logo-acces-concert.svg" alt="acces-concert" style="height:40px;margin-bottom:12px;" />
          <div style="font-size:22px;line-height:1.25;color:#0b1220;font-weight:800;">
            Merci ${escape(o.customerName ?? "")}, votre commande est confirmée
          </div>
          <div style="margin-top:6px;font-size:13px;color:#6b7280;">
            N° de commande&nbsp;: <b>${escape(o.orderId)}</b>
          </div>
        </td>
      </tr>
    </table>
  `;

  // ✅ Bandeau notice J-2 + Badge Assurance
  const j2Notice = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="padding:0 24px 12px 24px;">
          <div style="background:#ecfeff;border:1px solid #bae6fd;border-radius:8px;padding:12px 14px;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <div style="font-weight:800;color:#0b1220;">E-tickets envoyés automatiquement J-2</div>
              ${o.hasInsurance ? `
                <span style="display:inline-block;padding:4px 8px;border-radius:9999px;border:1px solid #16a34a;background:#dcfce7;color:#065f46;font-size:12px;font-weight:800;">
                  ${escape(o.insuranceLabel ?? "Assurance annulation activée")}
                  ${o.insuranceProvider ? `• ${escape(o.insuranceProvider)}` : ""}
                </span>` : ""}
            </div>
            <div style="margin-top:6px;font-size:13px;line-height:1.5;color:#0f172a;">
              Ils seront envoyés <b>deux jours avant la date du concert</b>
              ${o.customerEmail ? `à l’adresse <b>${escape(o.customerEmail)}</b>` : "à votre adresse e-mail"}.
              Pensez à vérifier votre dossier <b>Indésirables/Promotions</b> et à
              <b>ajouter notre adresse à vos contacts</b>.
            </div>
            <ul style="margin:8px 0 0 18px;padding:0;font-size:12px;color:#334155;line-height:1.55;">
              <li>Le jour J&nbsp;: présentez le PDF sur smartphone (luminosité max) ou imprimé.</li>
              <li>Chaque billet possède un code unique scanné à l’entrée.</li>
            </ul>
            ${o.hasInsurance ? `
              <div style="margin-top:8px;font-size:12px;color:#334155;">
                Pour utiliser l’assurance, conservez vos justificatifs et consultez les conditions dans la
                <a href="${o.supportUrl}" style="color:#026CDF;text-decoration:none;">FAQ</a>.
              </div>` : ""}
          </div>
        </td>
      </tr>
    </table>
  `;

  // CTA suivi
  const cta = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="padding:0 24px 8px 24px;text-align:center;">
          <a href="${o.accountUrl}" style="display:inline-block;padding:12px 16px;border-radius:8px;background:#0b1220;color:#fff;text-decoration:none;font-weight:800;">
            Suivre ma commande
          </a>
        </td>
      </tr>
    </table>
  `;

  const lines = o.lines.map(renderLine).join("");

  const insuranceRow = o.hasInsurance ? `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-top:1px solid #e5e7eb;background:#fafafa;">
      <div style="font-size:13px;color:#0b1220;font-weight:700;">
        ${escape(o.insuranceLabel ?? "Assurance annulation billetterie")}
        ${o.insuranceProvider ? `• ${escape(o.insuranceProvider)}` : ""}
      </div>
      <div style="font-size:12px;color:#16a34a;font-weight:800;">Activée</div>
    </div>
  ` : "";

  const detail = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px;">
      <tr>
        <td style="padding:0 24px 18px 24px;">
          <div style="border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
            <div style="background:#f8fafc;padding:12px 14px;border-bottom:1px solid #e5e7eb;font-weight:800;color:#0b1220;">
              Détail de la commande
            </div>
            ${lines}
            ${insuranceRow}
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-top:1px solid #e5e7eb;">
              <div style="font-size:13px;color:#6b7280;">Montant total payé</div>
              <div style="font-size:16px;color:#0b1220;font-weight:900;">${o.totalAmount.toFixed(2).replace(".", ",")} €</div>
            </div>
          </div>
        </td>
      </tr>
    </table>
  `;

  const help = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="padding:20px 24px;font-size:13px;color:#6b7280;text-align:center;">
          Paiement sécurisé via Mollie • Assurance ${escape(o.insuranceProvider ?? "annulation")} disponible<br/>
          Une question ? Consultez notre <a href="${o.supportUrl}" style="color:#026CDF;text-decoration:none;">FAQ</a>.
        </td>
      </tr>
    </table>
  `;

  const body = [header, j2Notice, cta, detail, TMEmailFooter(o.publicUrl)].join("");

  return TMEmailLayout({
    title: "Commande confirmée",
    previewText: o.previewText ?? "Votre commande est confirmée. Vos e-tickets seront envoyés automatiquement 2 jours avant le concert.",
    publicUrl: o.publicUrl,
    bodyHtml: body + help,
    trackingPixelUrl: o.trackingPixelUrl,
  });
}

/* --- Rendu d'une ligne --- */
function renderLine(l: OrderLine) {
  const meta: string[] = [];
  if (l.date) meta.push(escape(l.date));
  if (l.venue) meta.push(escape(l.venue));

  const seatParts = [
    l.section ? `Secteur ${escape(l.section)}` : "",
    l.row ? `Rang ${escape(l.row)}` : "",
    l.seat ? `Place ${escape(l.seat)}` : "",
  ].filter(Boolean);

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e5e7eb;">
      <tr>
        <td style="padding:12px 14px;" valign="top">
          <div style="font-weight:800;color:#0b1220;font-size:15px;">${escape(l.eventName)}</div>
          ${meta.length ? `<div style="color:#6b7280;font-size:13px;margin-top:2px;">${meta.join(" — ")}</div>` : ""}
          ${seatParts.length ? `<div style="color:#0b1220;font-size:13px;margin-top:6px;">${seatParts.join(" • ")}</div>` : ""}
          ${l.ticketType ? `<div style="color:#0b1220;font-size:12px;margin-top:6px;">Type : ${escape(l.ticketType)}</div>` : ""}
          ${l.holderName ? `<div style="color:#0b1220;font-size:12px;margin-top:4px;">Nom : ${escape(l.holderName)}</div>` : ""}
          ${typeof l.qty === "number" && typeof l.price === "number"
            ? `<div style="color:#0b1220;font-size:12px;margin-top:4px;">${l.qty} × ${l.price.toFixed(2).replace(".", ",")} €</div>`
            : ""}
        </td>
      </tr>
    </table>
  `;
}

function escape(s?: string) {
  return (s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
