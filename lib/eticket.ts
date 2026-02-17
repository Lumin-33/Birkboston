// lib/eticket.ts
import { createClient } from "@supabase/supabase-js";
import PDFDocument from "pdfkit";
import path from "node:path";
import fs from "node:fs";
import bwipjs from "bwip-js";
import QRCode from "qrcode";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import os from "node:os";
import SVGtoPDF from "svg-to-pdfkit";

// Fix valeur vs type (PDFKit)
type PDFDoc = InstanceType<typeof PDFDocument>;

/** ===== Types ===== */
export type TicketItem = {
  type?: string;        // "ticket"
  artist?: string;
  venue?: string;
  datetime?: string;
  category?: string;
  unit_price?: number;
  seatmapSlug?: string;
  seatmapUrl?: string;
  section?: string;
  row?: string;
  seat?: string;
  sku?: string;
  qty?: number;         // dépliée en 1 item = 1 page
  artistImageUrl?: string; // URL/chemin image artiste (déjà en base)
};

export type OrderData = {
  customer_name: string;
  order_ref: string;    // ex: ORDER-XXXX
  brand: string;
  site: string;
  support: string;
  items: TicketItem[];  // 1 item = 1 ticket/page
};

type LeadRow = {
  created_at: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  city: string | null;
  country: string | null;
  order_id: string;
  amount: number | null;
  custom_domain: string | null;
  shop_domain: string | null;
  products: any;        // JSONB (tableau réel ou { items: [...] })
};

/** ===== Supabase (server) ===== */
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

/** ===== Utils ===== */
export const mm = (n: number) => (n * 72) / 25.4;

export const FONT_REG = "AC-Regular";
export const FONT_BOLD = "AC-Bold";

/** Seatmap depuis un slug (fallback) */
export function resolveSeatmap(seatmapSlug?: string) {
  const file = `${seatmapSlug ?? "stade-de-france"}.jpeg`;
  const seatmapPath = path.resolve(process.cwd(), "public/seatmaps", file);
  return { seatmapPath, seatmapExists: fs.existsSync(seatmapPath) };
}

/** Seatmap spécifique à l’item (priorité à seatmapUrl) */
function resolveSeatmapForItem(item: TicketItem) {
  if (item.seatmapUrl) {
    const isAbs = path.isAbsolute(item.seatmapUrl);
    const rel = item.seatmapUrl.replace(/^\/+/, "");
    const p = isAbs ? item.seatmapUrl : path.resolve(process.cwd(), "public", rel);
    if (fs.existsSync(p)) {
      return { seatmapPath: p, seatmapExists: true };
    }
  }
  const slug = item.seatmapSlug ?? (item.venue ? slugifyVenueToSeatmap(item.venue) : undefined);
  return resolveSeatmap(slug);
}

export function newDoc() {
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: mm(14), bottom: mm(14), left: mm(14), right: mm(14) },
    autoFirstPage: false,
  });

  const regPath = path.resolve(process.cwd(), "public/fonts/averta/Averta-PE-Regular.otf");
  const boldPath = path.resolve(process.cwd(), "public/fonts/averta/Averta-Semibold.otf");

  doc.registerFont(FONT_REG, fs.readFileSync(regPath));
  doc.registerFont(FONT_BOLD, fs.readFileSync(boldPath));
  doc.font(FONT_REG);
  return doc as PDFDoc;
}

/** Charger une image depuis URL http(s) ou chemin local → Buffer */
async function loadImageBuffer(src?: string): Promise<Buffer | null> {
  if (!src) return null;
  try {
    if (/^https?:\/\//i.test(src)) {
      const res = await fetch(src);
      if (!res.ok) return null;
      const ab = await res.arrayBuffer();
      return Buffer.from(ab);
    } else {
      const p = path.isAbsolute(src) ? src : path.resolve(process.cwd(), "public", src.replace(/^\/+/, ""));
      if (fs.existsSync(p)) return fs.readFileSync(p);
    }
  } catch { /* ignore */ }
  return null;
}

/** Charger le SVG (logo) en string */
function loadSvgString(relativeFromPublic: string): string | null {
  try {
    const p = path.resolve(process.cwd(), "public", relativeFromPublic.replace(/^\/+/, ""));
    if (fs.existsSync(p)) return fs.readFileSync(p, "utf8");
  } catch { /* ignore */ }
  return null;
}

/** Teinter un SVG en monochrome (noir) sans toucher aux 'none' */
function tintSvg(svg: string, color = "#000000"): string {
  let s = svg.replace(/fill="(?!none)[^"]*"/gi, `fill="${color}"`);
  s = s.replace(/stroke="(?!none)[^"]*"/gi, `stroke="${color}"`);
  // ajoute des valeurs par défaut si absentes
  s = s.replace(/<svg\b([^>]*)>/i, `<svg$1 fill="${color}" stroke="${color}">`);
  return s;
}

/** === Filigrane tuilé + effet "brillant" (fond, dense, sans chevauchement fonctionnel) === */
function drawWatermarkTiledGlossy(doc: PDFDoc, text: string, pageW: number, pageH: number) {
  const layers: Array<{angle: number; stepMm: number; fontSize: number; darkOpacity: number; lightOpacity: number; offsetMm: number}> = [
    { angle: -32, stepMm: 18, fontSize: 10, darkOpacity: 0.085, lightOpacity: 0.06,  offsetMm: 0.35 },
    { angle:  32, stepMm: 22, fontSize: 9,  darkOpacity: 0.060, lightOpacity: 0.045, offsetMm: 0.30 },
  ];

  for (const L of layers) {
    const step = mm(L.stepMm);
    const offset = mm(L.offsetMm);

    // OMBRE
    doc.save();
    doc.rotate(L.angle, { origin: [pageW / 2, pageH / 2] });
    doc.font(FONT_BOLD).fontSize(L.fontSize).fillColor("#0B0F19");
    doc.opacity(L.darkOpacity);
    const startX = -pageW, endX = pageW * 2, startY = -pageH, endY = pageH * 2;
    for (let y = startY; y < endY; y += step) {
      for (let x = startX; x < endX; x += step) {
        doc.text(text, x, y, { lineBreak: false });
      }
    }
    doc.restore();

    // REFLET
    doc.save();
    doc.rotate(L.angle, { origin: [pageW / 2, pageH / 2] });
    doc.font(FONT_BOLD).fontSize(L.fontSize).fillColor("#FFFFFF");
    doc.opacity(L.lightOpacity);
    for (let y = -pageH; y < pageH * 2; y += step) {
      for (let x = -pageW; x < pageW * 2; x += step) {
        doc.text(text, x + offset, y + offset, { lineBreak: false });
      }
    }
    doc.restore();

    doc.opacity(1);
  }
}

/** Codes visuels */
export async function genBarcodePng(payload: string): Promise<Buffer> {
  return bwipjs.toBuffer({
    bcid: "code128",
    text: payload,
    scale: 2,
    height: 12,
    includetext: false,
    padding: 0,
  });
}

export async function genQrPng(url: string, sizePx = 600): Promise<Buffer> {
  return QRCode.toBuffer(url, { width: sizePx, margin: 0 });
}

/** URL QR signée (HMAC) */
export function buildQrUrl(baseSite: string, orderRef: string, pageIndex: number) {
  const site = (baseSite || "https://www.acces-concert.fr/").replace(/\/$/, "");
  const payload = `${orderRef}:${pageIndex}`;
  const secret = process.env.QR_SIGNING_SECRET || "dev-secret-change-me";
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex").slice(0, 32);
  return `${site}/t/${orderRef}-${pageIndex}?sig=${sig}`;
}

/** Slug seatmap par défaut d’après le lieu */
function slugifyVenueToSeatmap(venue?: string): string | undefined {
  if (!venue) return undefined;
  const base = venue.split("-")[0].trim().toLowerCase();
  return base
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Lecture de la commande + expansion des items en tickets/pages */
/** Lecture de la commande + expansion des items en tickets/pages */
export async function fetchOrder(orderRef: string): Promise<OrderData> {
  const { data, error } = await supabase
    .from("checkout_leads")
    .select("*")
    .eq("lead_human_order_id", orderRef)
    .single<LeadRow>();

  if (error || !data) {
    // on loggue un peu pour debug si besoin
    console.error("[eticket] Lead introuvable pour", orderRef, error);
    throw new Error("Commande introuvable");
  }

  // Idéalement on pourrait un jour déduire le domaine à partir de shop_domain
  const site = "https://www.acces-concert.fr/";

  const rawProducts = (data as any).products;
  const arrayShape: any[] | null = Array.isArray(rawProducts) ? (rawProducts as any[]) : null;
  const itemsShape: any[] =
    !arrayShape && rawProducts?.items && Array.isArray(rawProducts.items)
      ? (rawProducts.items as any[])
      : [];

  const items: TicketItem[] = [];

  // Helper pour construire un texte de date lisible
  const fallbackDate = new Date(data.created_at);
  const fallbackDateLabel = fallbackDate.toLocaleString("fr-FR", {
    year: "numeric",
    month: "long",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

  /** Normalise une date d’item à partir du produit brut */
  const buildDateTimeLabel = (p: any): string => {
    // 1) On privilégie TOUJOURS ce qui vient de la BDD (session_label mis à jour)
    const raw = (p.session_label ?? p.datetime ?? "").toString().trim();

    if (raw && raw.toLowerCase() !== "assurance") {
      return raw;
    }

    // 2) Fallback : date de création du lead
    return fallbackDateLabel;
  };

  /** Est-ce qu'on doit ignorer cette ligne pour l’e-ticket ? (assurances, extras) */
  const isAncillary = (p: any): boolean => {
    const id = (p.id ?? "").toString().toLowerCase();
    const name = (p.name ?? "").toString().toLowerCase();
    const label = (p.session_label ?? "").toString().toLowerCase();

    if (id.includes("insurance")) return true;
    if (name.includes("assurance")) return true;
    if (label === "assurance") return true;

    return false;
  };

  // ===== Cas products = [ ... ] (le plus courant chez toi) =====
  if (arrayShape) {
    for (const p of arrayShape) {
      // On saute tout ce qui est Assurance / extras
      if (isAncillary(p)) continue;

      const qty = Math.max(1, Number(p.qty ?? 1));
      const unitPrice = p.price_cents != null ? Number(p.price_cents) / 100 : 0;
      const datetimeLabel = buildDateTimeLabel(p);

      for (let k = 0; k < qty; k++) {
        items.push({
          type: "ticket",
          artist: p.artist ?? "Événement",
          venue: p.venue ?? [data.city, data.country].filter(Boolean).join(" - "),
          datetime: datetimeLabel,
          category: p.name ?? "Placement libre",
          unit_price: unitPrice,
          seatmapSlug: slugifyVenueToSeatmap(p.venue),
          seatmapUrl: p.seatmap_url ?? undefined,
          qty: 1,
          artistImageUrl: p.image_url ?? p.artist_image_url ?? undefined,
        });
      }
    }
  }
  // ===== Cas products = { items: [...] } =====
  else if (itemsShape.length) {
    for (const it of itemsShape) {
      if (isAncillary(it)) continue;

      const qty = Math.max(1, Number(it.qty ?? 1));
      const datetimeLabel = buildDateTimeLabel(it);
      const unitPrice = Number(it.unit_price ?? 0);

      for (let k = 0; k < qty; k++) {
        items.push({
          type: "ticket",
          artist: it.artist ?? "Événement",
          venue: it.venue ?? [data.city, data.country].filter(Boolean).join(" - "),
          datetime: datetimeLabel,
          category: it.category ?? "Placement libre",
          unit_price: unitPrice,
          seatmapSlug: it.seatmapSlug ?? slugifyVenueToSeatmap(it.venue),
          seatmapUrl: it.seatmap_url ?? undefined,
          qty: 1,
          artistImageUrl: it.image_url ?? it.artist_image_url ?? undefined,
        });
      }
    }
  }

  // ===== Si pour une raison quelconque rien n’a été construit =====
  if (items.length === 0) {
    items.push({
      type: "ticket",
      artist: "Événement",
      venue: [data.city, data.country].filter(Boolean).join(" - "),
      datetime: fallbackDateLabel,
      category: "Placement libre",
      unit_price: Number(data.amount ?? 0),
      seatmapSlug: "stade-de-france",
      qty: 1,
      artistImageUrl: undefined,
    });
  }

  return {
    customer_name: [data.first_name, data.last_name].filter(Boolean).join(" ") || data.email,
    order_ref: data.order_id,
    brand: "", // fallback explicite
    site,
    support: "emailservices@acces-concert.fr",
    items,
  };
}

/** Dessin d’UNE page billet pour UN item — anti-chevauchement */
export async function drawTicketPage(opts: {
  doc: PDFDoc;
  order: OrderData;
  item: TicketItem;
  pageIndex: number; // 1-based
  pageCount: number;
  barcodePng: Buffer;
  qrPng: Buffer;
}) {
  const { doc, order, item, pageIndex, pageCount, barcodePng, qrPng } = opts;

  doc.addPage();
  doc.font(FONT_REG);

  // === Filigrane "glossy" DENSE en FOND : nom du titulaire ===
  const W = doc.page.width;
  const H = doc.page.height;
  drawWatermarkTiledGlossy(doc, String(order.customer_name), W, H);

  // Géométrie de page
  const mx = doc.page.margins.left;
  const my = doc.page.margins.top;
  const w = W - mx - doc.page.margins.right;
  const h = H - my - doc.page.margins.bottom;

  // Carte
  doc.roundedRect(mx, my, w, h, 6).lineWidth(1).stroke("#D1D5DB");

  // Bandeau bleu (header)
  const bandH = mm(82);
  const bandY = my;
  doc.save();
  doc.roundedRect(mx + 1, bandY, w - 2, bandH - 2, 6).fill("#DCEBFF");
  doc.restore();

  // Mise en page header
  const padX = mm(12);
  const rightPad = mm(8);
  const qrSize = mm(30);
  const qrX = mx + w - rightPad - qrSize;
  const qrY = bandY + mm(8);

  const leftX = mx + padX;
  const leftW = (qrX - mm(8)) - leftX;
  let y = bandY + mm(12);

  // === LOGO acces-concerts (SVG) — NOIR — en haut à gauche du bandeau ===
  const rawLogoSvg = loadSvgString("logo-acces-concert.svg"); // public/logo-acces-concert.svg
  const logoSvg = rawLogoSvg ? tintSvg(rawLogoSvg, "#000000") : null;
  const logoH = mm(12);
  const logoW = mm(34);
  const logoX = leftX;
  const logoY = y;
  if (logoSvg) {
    SVGtoPDF(doc, logoSvg, logoX, logoY, { width: logoW, height: logoH, preserveAspectRatio: "xMinYMin meet" as any });
  }

  // Texte marque à droite du logo
  const brandX = logoX + logoW + mm(6);
  const brandW = Math.max(10, leftW - (brandX - leftX));
  doc.font(FONT_BOLD).fontSize(11).fillColor("#000").text(order.brand || "", brandX, y + mm(1), { width: brandW });
  y += mm(6);
  doc.font(FONT_REG).fontSize(9).fillColor("#000").text("", brandX, y, { width: brandW });
  y = bandY + mm(28); // on aligne le reste sous le header (logo + textes)

  // Code-barres (toujours dans le bandeau)
  const barcodeH = mm(12);
  doc.image(barcodePng, leftX, y, { width: leftW, height: barcodeH });
  y += barcodeH + mm(4);

  // Titre (dans le bandeau)
  const bandSafeBottom = bandY + bandH - mm(12);
  const titleText = item.artist ?? "";
  const titleOpts: { width: number; align: "center" | "left" | "right" | "justify"; lineGap: number } = {
    width: leftW, align: "center", lineGap: 1.2,
  };
  let titleFontSize = 18;
  doc.font(FONT_BOLD).fontSize(titleFontSize);
  let titleH = doc.heightOfString(titleText, titleOpts);

  const pillH = mm(10);
  const spaceNeededBelowTitle = pillH + mm(6);
  while (y + titleH + spaceNeededBelowTitle > bandSafeBottom && titleFontSize > 14) {
    titleFontSize -= 1;
    doc.font(FONT_BOLD).fontSize(titleFontSize);
    titleH = doc.heightOfString(titleText, titleOpts);
  }

  doc.font(FONT_BOLD).fontSize(titleFontSize).fillColor("#000").text(titleText, leftX, y, titleOpts);
  y += titleH + mm(4);

  // Capsule date
  const pillPadX = mm(6);
  const pillW = Math.max(Math.min(leftW, w - mm(110)), mm(105));
  const pillX = leftX + (leftW - pillW) / 2;
  const pillY = y;
  doc.save(); doc.roundedRect(pillX, pillY, pillW, pillH, 2).fill("#fff"); doc.restore();


  // ORIGINEL : capsule date propre
doc.font(FONT_BOLD).fontSize(11).fillColor("#000")
  .text(item.datetime ?? "", leftX + pillPadX, pillY + mm(1.5), {
    width: leftW - pillPadX * 2,
    align: "center",
  });



  y += pillH + mm(7);

  // Lieu
  doc.font(FONT_BOLD).fontSize(12).fillColor("#000").text(item.venue ?? "", mx, y, { width: w, align: "center" });

  // QR dans le bandeau (côté droit)
  doc.image(qrPng, qrX, qrY, { width: qrSize, height: qrSize });

  // === BANNIÈRE ARTISTE (entre bandeau et panneau d'infos) ===
  const bannerGapTop = mm(8);
  const bannerH = mm(38); // hauteur de bannière
  const bannerX = mx + mm(10);
  const bannerW = w - mm(20);
  const bannerY = bandY + bandH + bannerGapTop;

  const artistBannerBuf = await loadImageBuffer(item.artistImageUrl);
  if (artistBannerBuf) {
    // cadre doux
    doc.roundedRect(bannerX, bannerY, bannerW, bannerH, 6).stroke("#E5E7EB");
    // image, centrée & recadrée
    doc.image(artistBannerBuf, bannerX, bannerY, {
      width: bannerW,
      height: bannerH,
      fit: [bannerW, bannerH],
      align: "center",
      valign: "center",
    });
  }

  // ===== Panneau infos en dessous de la bannière =====
  const panelTop = bannerY + (artistBannerBuf ? bannerH : 0) + mm(10);
  const panelH2  = mm(30);
  const panelX   = mx + mm(12);
  const panelW   = w - mm(24);
  const colGx    = panelX + mm(8);
  const colW     = (panelW - mm(16)) / 2;
  const colDx    = colGx + colW;
  const row1Y    = panelTop + mm(6);
  const rowGap   = mm(11);

  // Fond + contour
  doc.save(); doc.roundedRect(panelX, panelTop, panelW, panelH2, 5).fill("#F9FAFB"); doc.restore();
  doc.roundedRect(panelX, panelTop, panelW, panelH2, 5).stroke("#E5E7EB");

  // séparateur vertical
  doc.save();
  const midX = panelX + panelW / 2;
  doc.moveTo(midX, panelTop + mm(6)).lineTo(midX, panelTop + panelH2 - mm(6)).lineWidth(0.5).strokeColor("#E5E7EB").stroke();
  doc.restore();

  // Col G
  const priceStr = `${(item.unit_price ?? 0).toFixed(2)} EUR`;
  doc.font(FONT_REG).fontSize(9).fillColor("#6B7280").text("Titulaire du billet", colGx, row1Y, { width: colW });
  doc.font(FONT_BOLD).fontSize(10.5).fillColor("#0B0F19").text(String(order.customer_name), colGx, row1Y + mm(4.2), { width: colW });

  doc.font(FONT_REG).fontSize(9).fillColor("#6B7280").text("Prix unitaire (TTC)", colGx, row1Y + rowGap, { width: colW });
  const priceY = row1Y + rowGap + mm(4.2);
  doc.font(FONT_BOLD).fontSize(11).fillColor("#0B0F19").text(priceStr, colGx, priceY, { width: colW });
  doc.save(); doc.moveTo(colGx, priceY + mm(6.5)).lineTo(colGx + colW, priceY + mm(6.5)).lineWidth(0.5).strokeColor("#E5E7EB").stroke(); doc.restore();

  // Col D
  const categoryText = item.category ?? "Placement libre";
  doc.font(FONT_REG).fontSize(9).fillColor("#6B7280").text("Catégorie", colDx, row1Y, { width: colW, align: "right" });

  const chipPadX = mm(4), chipH = mm(8);
  doc.font(FONT_BOLD).fontSize(10);
  const chipTextW = doc.widthOfString(categoryText);
  const chipW = Math.min(colW, chipTextW + chipPadX * 2 + mm(2));
  const chipX = colDx + colW - chipW;
  const chipY = row1Y + mm(4.2);
  doc.save(); doc.roundedRect(chipX, chipY, chipW, chipH, 3).fill("#EEF2FF"); doc.restore();
  doc.font(FONT_BOLD).fontSize(10).fillColor("#111827").text(categoryText, chipX, chipY + mm(1.1), { width: chipW, align: "center" });

  doc.font(FONT_REG).fontSize(9).fillColor("#6B7280").text("Réf. commande", colDx, row1Y + rowGap, { width: colW, align: "right" });

  const refBoxH = mm(9.5);
  const refBoxW = Math.min(colW, mm(74));
  const refBoxX = colDx + colW - refBoxW;
  const refBoxY = row1Y + rowGap + mm(3.6);
  doc.save(); doc.roundedRect(refBoxX, refBoxY, refBoxW, refBoxH, 3).fillAndStroke("#FFFFFF", "#E5E7EB"); doc.restore();
  doc.font(FONT_REG).fontSize(9.5).fillColor("#0B0F19").text(String(order.order_ref), refBoxX + mm(2.2), refBoxY + mm(1.5), {
    width: refBoxW - mm(4.4), align: "right",
  });

  // Micro-note
  const noteY = panelTop + panelH2 + mm(1.8);
  doc.font(FONT_REG).fontSize(8).fillColor("#6B7280")
    .text("Conservez ce billet avec une pièce d’identité. Contact support : emailservices@acces-concert.fr", panelX, noteY, { width: panelW, align: "center" });

  // Seatmap (bas de page)
  const gap = mm(6);
  const seatTop = noteY + mm(8) + gap;
  const footerTop = H - my - mm(12);
  const seatAreaH = Math.max(0, footerTop - seatTop - gap);
  const seatImgW = w - mm(24);
  const seatImgX = mx + mm(12);
  const seatImgY = seatTop;

  const { seatmapPath, seatmapExists } = resolveSeatmapForItem(item);
  if (seatmapExists && seatmapPath && seatAreaH > mm(20)) {
    doc.roundedRect(seatImgX, seatImgY - mm(2), seatImgW, seatAreaH + mm(4), 6).stroke("#E5E7EB");
    doc.image(seatmapPath, seatImgX, seatImgY, {
      width: seatImgW, height: seatAreaH, fit: [seatImgW, seatAreaH], align: "center", valign: "center",
    });
    doc.font(FONT_REG).fontSize(8).fillColor("#6B7280")
      .text("Plan d’accès (indicatif)", seatImgX, seatImgY + seatAreaH + mm(2), { width: seatImgW, align: "center" });
  }


  // ORIGINEL : footer propre en prod
doc.font(FONT_REG).fontSize(8.5).fillColor("#6B7280")
  .text(
    `Émis le ${new Date().toLocaleString("fr-FR")} - ${order.brand || "AccesConcert"} - https://www.acces-concert.fr/ - ${order.support}`,
    mx + mm(12),
   H - my - mm(10)
  );



  // Compteur
  const counterY = my - mm(6);
  doc.font(FONT_BOLD).fontSize(10).fillColor("#000").text(`Billet ${pageIndex}/${pageCount}`, mx, counterY, { width: w, align: "right" });
}

/** Chiffrement/permissions via qpdf (optionnel) */
async function encryptWithQpdf(input: Buffer, opts?: { ownerPassword?: string }) {
  return await new Promise<Buffer>((resolve, reject) => {
  const owner = opts?.ownerPassword || process.env.PDF_OWNER_PASSWORD || "AccesConcertOwner!";
    const tmp = os.tmpdir();
    const inPath  = path.join(tmp, `ticket-in-${Date.now()}.pdf`);
    const outPath = path.join(tmp, `ticket-out-${Date.now()}.pdf`);
    fs.writeFileSync(inPath, input);

    const args = [
      inPath, outPath,
      "--encrypt", owner, "", "256",
      "--",
      "--disallow", "modify,annotate,assemble,form,extract",
      "--print=low"
    ];

    const p = spawn("qpdf", args);
    let stderr = "";
    p.on("error", (err) => reject(err)); // évite uncaughtException si qpdf absent
    p.stderr.on("data", d => { stderr += String(d); });
    p.on("close", (code) => {
      try {
        if (code === 0 && fs.existsSync(outPath)) {
          const out = fs.readFileSync(outPath);
          fs.unlinkSync(inPath); fs.unlinkSync(outPath);
          resolve(out);
        } else {
          reject(new Error(stderr || `qpdf exit ${code}`));
        }
      } catch (e) { reject(e as Error); }
    });
  });
}

/** Buffer → Response (avec post-traitement sécurité si qpdf dispo) */
export async function docToResponse(doc: PDFDoc): Promise<Response> {
  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve) => doc.on("end", () => resolve(Buffer.concat(chunks))));
  doc.on("data", (c) => chunks.push(c as Buffer));
  doc.end();

  let buf = await done;

  try {
    buf = await encryptWithQpdf(buf); // commente cette ligne si qpdf absent
  } catch {
    // qpdf indisponible : on renvoie le PDF sans chiffrement
  }

  return new Response(new Uint8Array(buf), { 
    headers: { 
    "Content-Type": "application/pdf" ,
    "Cache-Control": "no-store, max-age=0",

      },
   });
}
