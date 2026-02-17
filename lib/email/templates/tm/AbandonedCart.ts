// lib/email/templates/tm/AbandonedCart.ts
// Relance panier abandonné (style Ticketmaster)

import { TMEmailLayout } from "./TMEmailLayout";
import { TMEmailFooter } from "./TMEmailFooter";

export type AbandonedCartItem = {
  eventName: string;
  date: string;
  venue: string;
  seats?: string;       // ex "Secteur A • Rang 3 • Places 12-13"
  priceEach?: string;   // "59,00 €"
  imageUrl?: string;    // visuel event
};

export type AbandonedCartOpts = {
  publicUrl: string;
  resumeUrl: string;      // lien pour reprendre la commande
  supportUrl: string;
  customerName?: string;
  items: AbandonedCartItem[];
  discountCode?: string;
  discountNote?: string;  // ex "Valable 24h"
  previewText?: string;
  trackingPixelUrl?: string;
};

export function renderAbandonedCartEmail(o: AbandonedCartOpts) {
  const header = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="padding:20px 24px 0 24px;">
          <div style="font-size:22px;line-height:1.2;color:#0b1220;font-weight:700;">Vous étiez sur le point de finaliser…</div>
          ${o.customerName ? `<div style="margin-top:6px;font-size:13px;color:#6b7280;">Bonjour ${escape(o.customerName)}, nous avons réservé votre sélection quelques heures.</div>` : ""}
        </td>
      </tr>
    </table>
  `;

  const cta = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td style="height:12px;"></td></tr>
      <tr>
        <td style="padding:0 24px;">
          <a href="${o.resumeUrl}" style="background:#026CDF;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 18px;border-radius:6px;display:inline-block;">
            Reprendre ma commande
          </a>
          <div style="font-size:12px;color:#6b7280;margin-top:8px;">
            Des questions ? <a href="${o.supportUrl}" style="color:#026CDF;text-decoration:none;">Aide / FAQ</a>
          </div>
        </td>
      </tr>
    </table>
  `;

  const voucher = o.discountCode ? `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;">
      <tr>
        <td style="padding:0 24px;">
          <div style="background:#F8FAFF;border:1px dashed #026CDF;border-radius:6px;padding:12px 14px;">
            <div style="font-size:13px;color:#0b1220;">Code promo réservé :</div>
            <div style="margin-top:4px;font-weight:800;font-size:18px;letter-spacing:.6px;">${escape(o.discountCode)}</div>
            ${o.discountNote ? `<div style="margin-top:4px;font-size:12px;color:#6b7280;">${escape(o.discountNote)}</div>` : ""}
          </div>
        </td>
      </tr>
    </table>
  ` : "";

  const items = o.items.map(renderItem).join("");

  const list = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;">
      <tr>
        <td style="padding:0 24px 18px 24px;">
          <div style="border:1px solid #e5e7eb;border-radius:6px;overflow:hidden;">
            <div style="background:#f8fafc;padding:10px 14px;border-bottom:1px solid #e5e7eb;font-weight:700;color:#0b1220;">Votre sélection</div>
            ${items}
          </div>
        </td>
      </tr>
    </table>
  `;

  const body = [header, cta, voucher, list, TMEmailFooter(o.publicUrl)].join("");

  return TMEmailLayout({
    title: "Vous n'êtes plus qu'à un clic",
    previewText: o.previewText ?? "Vos places vous attendent encore.",
    publicUrl: o.publicUrl,
    bodyHtml: body,
    trackingPixelUrl: o.trackingPixelUrl,
  });
}

function renderItem(i: AbandonedCartItem) {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e5e7eb;">
      <tr>
        <td style="padding:12px 14px;" valign="top">
          <div style="display:flex;gap:12px;align-items:flex-start;">
            ${i.imageUrl ? `<img src="${i.imageUrl}" width="84" height="84" alt="" style="display:block;border:1px solid #e5e7eb;border-radius:6px;">` : ""}
            <div>
              <div style="font-weight:700;color:#0b1220;font-size:15px;">${escape(i.eventName)}</div>
              <div style="color:#6b7280;font-size:13px;margin-top:2px;">${escape(i.date)} — ${escape(i.venue)}</div>
              ${i.seats ? `<div style="color:#0b1220;font-size:13px;margin-top:6px;">${escape(i.seats)}</div>` : ""}
              ${i.priceEach ? `<div style="color:#0b1220;font-size:13px;margin-top:6px;">${escape(i.priceEach)} / billet</div>` : ""}
            </div>
          </div>
        </td>
      </tr>
    </table>
  `;
}

function escape(s?: string) {
  return (s ?? "")
    .replaceAll("&","&amp;").replaceAll("<","&lt;")
    .replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
}
