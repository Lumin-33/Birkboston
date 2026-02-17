import { TMEmailLayout } from "./TMEmailLayout";
import { TMEmailFooter } from "./TMEmailFooter";

type TextLine = { label: string; unitPrice: number; qty: number };

export type ExactTextEmailOpts = {
  publicUrl: string;     // ex: https://www.acces-concert.fr
  orderId: string;       // ex: tm-the-weeknd-mffvkz5w
  customerName: string;  // ex: Romane.c Carvat
  customerEmail: string; // ex: romane.carvat@icloud.com
  artist: string;        // ex: THE WEEKND
  dateText?: string;     // ex: "Samedi 28 février 2026 à 20:00" (ou "—")
  venue: string;         // ex: "STADE DE FRANCE"
  lines: TextLine[];     // [{label:"Assurance annulation billetterie", unitPrice:9.99, qty:1}, ...]
  totalAmount: number;   // ex: 311.99
  faqUrl: string;        // ex: https://www.acces-concert.fr/fr/faq
};

const euro = (n: number) => `${n.toFixed(2).replace(".", ",")} €`;
const esc = (s?: string) =>
  (s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export function renderOrderConfirmationExactTextEmail(o: ExactTextEmailOpts) {
  // Header avec logo (on ne touche pas au logo ni au footer)
  const header = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="padding:24px 24px 8px;text-align:left;">
          <img src="${o.publicUrl}/logo-tm-mollie-page.png" alt="acces-concert" style="height:32px;" />
        </td>
      </tr>
    </table>
  `;

  const linesHtml = o.lines
    .map(l => `• ${esc(l.label)} — ${euro(l.unitPrice)} / billet × ${l.qty}`)
    .join("<br/>");

  const bodyText = `
    <div style="padding:0 24px;font-size:14px;line-height:1.6;color:#0b1220;">
      Bonjour ${esc(o.customerName)},
      <br/><br/>
      Merci pour votre confiance. Votre commande <b>#${esc(o.orderId)}</b> est confirmée.<br/>
      Vos E-tickets vous seront envoyés automatiquement <b>2 jours avant le concert</b>, à cette adresse (${esc(o.customerEmail)}).
      <br/><br/>
      <b>Événement</b><br/>
      • Artiste : ${esc(o.artist)}<br/>
      • Date : ${esc(o.dateText ?? "—")}<br/>
      • Lieu : ${esc(o.venue)}
      <br/><br/>
      <b>Billets</b><br/>
      ${linesHtml}
      <br/><br/>
      <b>Total payé : ${euro(o.totalAmount)}</b>
      <br/><br/>
      <b>Réception des E-tickets (automatique J-2)</b><br/>
      Vous recevrez vos billets automatiquement J-2 directement par e-mail.
      <br/><br/>
      <b>Le jour du concert</b><br/>
      • Présentez vos E-tickets PDF (impression ou smartphone, luminosité au max).<br/>
      • Chaque billet comporte un code unique scanné à l’entrée.
      <br/><br/>
      Besoin d’aide ? Répondez à cet e-mail, nous sommes là pour vous.<br/>
      — AccesConcert – Service Clients<br/>
      FAQ : ${esc(o.faqUrl)}
    </div>
  `;

  return TMEmailLayout({
    title: "Commande confirmée",
    previewText: "Vos E-tickets arrivent automatiquement J-2.",
    publicUrl: o.publicUrl,
    bodyHtml: header + bodyText + TMEmailFooter(o.publicUrl),
  });
}
