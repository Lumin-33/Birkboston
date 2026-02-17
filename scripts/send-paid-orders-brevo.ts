// scripts/send-paid-orders-brevo.ts
// Usage :
//  - Test sur ton mail :
//      pnpm tsx scripts/send-paid-orders-brevo.ts --file scripts/paid-orders.json --test ton@email.com
//  - Envoi massif :
//      pnpm tsx scripts/send-paid-orders-brevo.ts --file scripts/paid-orders.json
//  - Options :
//      --dry-run  (log sans envoyer)   |   --locale fr (par défaut)
//
// Prérequis .env :
//   BREVO_API_KEY=xxxxx
//   EMAIL_FROM_NAME="acces-concert"
//   EMAIL_FROM_ADDRESS="no-reply@acces-concert.fr"

import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import * as SibApiV3Sdk from "sib-api-v3-sdk";

import { renderOrderConfirmationEticketEmail } from "../lib/email/templates/order-confirmation-eticket";
// ⚠️ notre lib exporte makeOrderKey → on l'importe sous le nom attendu ici
import { makeOrderKey as createOrderKey } from "../lib/order-link";

/* -------------------- Types côté input -------------------- */
type PaidOrderProduct = {
  id: string;
  qty: number;
  city?: string | null;
  name: string;
  venue?: string | null;
  artist?: string | null;
  image_url?: string | null;
  price_cents: number;
  session_label?: string | null;
};

type PaidOrder = {
  id: string;
  order_id: string;
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  total_amount_eur: string; // ex "311.99"
  currency: "EUR";
  created_at: string;
  shop_domain?: string | null;   // ex: "www.acces-concert.fr"
  custom_domain?: string | null; // ex: "www.acces-concerts.fr"
  products: PaidOrderProduct[];
};

/* -------------------- CLI flags -------------------- */
function getArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && process.argv[idx + 1]) return process.argv[idx + 1];
  return undefined;
}
function boolFlag(flag: string): boolean {
  return process.argv.includes(flag);
}

const FILE = getArg("--file");
const TEST_EMAIL = getArg("--test");
const DRY_RUN = boolFlag("--dry-run");
const LOCALE = (getArg("--locale") || "fr").trim();

if (!FILE) {
  console.error("❌ Manque --file <path-vers-json>");
  process.exit(1);
}

/* -------------------- Env & Brevo init -------------------- */
const BREVO_API_KEY = process.env.BREVO_API_KEY;
const FROM_NAME = process.env.EMAIL_FROM_NAME || "acces-concert";
const FROM_ADDRESS = process.env.EMAIL_FROM_ADDRESS || "no-reply@acces-concert.fr";

if (!BREVO_API_KEY) {
  console.error("❌ Manque BREVO_API_KEY dans l'env");
  process.exit(1);
}

const client = (SibApiV3Sdk as any).ApiClient.instance;
client.authentications["api-key"].apiKey = BREVO_API_KEY;
const brevo = new (SibApiV3Sdk as any).TransactionalEmailsApi();

/* -------------------- Helpers -------------------- */
function nice(str?: string | null) {
  return (str || "").toString().trim();
}

function pickPublicUrl(o: PaidOrder): string {
  const host = nice(o.custom_domain) || nice(o.shop_domain) || "www.acces-concerts.fr";
  const scheme = host.startsWith("http") ? "" : "https://";
  return `${scheme}${host}`;
}

type TextLine = { label: string; unitPrice: number; qty: number };

function buildLines(products: PaidOrderProduct[]): {
  lines: TextLine[];
  hasInsurance: boolean;
} {
  const lines: TextLine[] = [];
  let hasInsurance = false;

  for (const p of products) {
    const isInsurance =
      p.id?.toLowerCase() === "insurance" ||
      p.name?.toLowerCase().includes("assurance");

    if (isInsurance) {
      hasInsurance = true;
      continue; // on n’affiche pas l’assurance dans le tableau
    }

    const unitPrice = (p.price_cents ?? 0) / 100;
    const parts = [nice(p.artist), nice(p.name), nice(p.session_label)]
      .filter(Boolean)
      .join(" — ");

    lines.push({
      label: parts || nice(p.name),
      unitPrice,
      qty: p.qty ?? 1,
    });
  }

  return { lines, hasInsurance };
}

function buildSubject(lines: TextLine[], orderId: string): string {
  const first = lines[0];
  const base = "Confirmation de commande";
  if (first?.label) return `acces-concert — ${base} • ${first.label}`;
  return `acces-concert — ${base} #${orderId}`;
}

async function sendOneBrevo({
  toEmail,
  toName,
  subject,
  html,
}: {
  toEmail: string;
  toName?: string;
  subject: string;
  html: string;
}) {
  const payload = new (SibApiV3Sdk as any).SendSmtpEmail();
  payload.to = [{ email: toEmail, name: toName || toEmail }];
  payload.sender = { name: FROM_NAME, email: FROM_ADDRESS };
  payload.subject = subject;
  payload.htmlContent = html;

  return await brevo.sendTransacEmail(payload);
}

function loadOrders(filePath: string): PaidOrder[] {
  const abs = path.resolve(filePath);
  const raw = fs.readFileSync(abs, "utf8");
  const data = JSON.parse(raw);
  if (!Array.isArray(data)) throw new Error("Le JSON doit être un tableau d’objets commande");
  return data as PaidOrder[];
}

/* -------------------- Main -------------------- */
(async () => {
  const orders = loadOrders(FILE!);

  // MODE TEST
  if (TEST_EMAIL) {
    const sample = orders[0];
    const publicUrl = pickPublicUrl(sample);
    const orderKey = createOrderKey(sample.order_id, sample.email);

    const { lines } = buildLines(sample.products);
    const totalAmount =
      Number.parseFloat(String(sample.total_amount_eur).replace(",", ".")) || 0;

    // juste pour logs:
    const accountUrl = `${publicUrl}/${LOCALE}/freshmode/billing?order=${encodeURIComponent(
      sample.order_id
    )}&key=${encodeURIComponent(orderKey)}`;

    const html = renderOrderConfirmationEticketEmail({
      publicUrl,
      orderId: sample.order_id,
      customerName: [nice(sample.first_name), nice(sample.last_name)].filter(Boolean).join(" ") || "Client",
      shopName: "acces-concert",
      shopDomain: new URL(publicUrl).host,
      lines,
      totalAmount,
      locale: LOCALE,        // ✅ important
      orderKey,              // ✅ fourni au template (il reconstruit l’URL)
      faqUrl: `${publicUrl}/${LOCALE}/faq`,
      toEmail: TEST_EMAIL,
    });

    const subject = "[TEST] " + buildSubject(lines, sample.order_id);

    if (DRY_RUN) {
      console.log("ℹ️ DRY-RUN TEST — aucun envoi");
      console.log({ to: TEST_EMAIL, subject, accountUrl, publicUrl, orderKey, locale: LOCALE });
      process.exit(0);
    }

    await sendOneBrevo({ toEmail: TEST_EMAIL, toName: undefined, subject, html });
    console.log(`✅ Test envoyé à ${TEST_EMAIL}`);
    process.exit(0);
  }

  // ENVOI MASSIF
  let ok = 0, ko = 0;
  for (const o of orders) {
    try {
      const publicUrl = pickPublicUrl(o);
      const orderKey = createOrderKey(o.order_id, o.email);
      const { lines } = buildLines(o.products);
      const totalAmount =
        Number.parseFloat(String(o.total_amount_eur).replace(",", ".")) || 0;
      const customerName =
        [nice(o.first_name), nice(o.last_name)].filter(Boolean).join(" ") || undefined;

      // pour logs:
      const accountUrl = `${publicUrl}/${LOCALE}/freshmode/billing?order=${encodeURIComponent(
        o.order_id
      )}&key=${encodeURIComponent(orderKey)}`;

      const html = renderOrderConfirmationEticketEmail({
        publicUrl,
        orderId: o.order_id,
        customerName: customerName || "Client",
        shopName: "acces-concert",
        shopDomain: new URL(publicUrl).host,
        lines,
        totalAmount,
        locale: LOCALE,   // ✅
        orderKey,         // ✅
        faqUrl: `${publicUrl}/${LOCALE}/faq`,
        toEmail: o.email,
      });

      const subject = buildSubject(lines, o.order_id);

      if (DRY_RUN) {
        console.log(`DRY-RUN → ${o.email} | ${subject} | ${accountUrl}`);
        continue;
      }

      await sendOneBrevo({ toEmail: o.email, toName: customerName, subject, html });
      ok++;
      console.log(`✅ ${o.order_id} → ${o.email}`);
    } catch (e: any) {
      ko++;
      console.error(`❌ ${o.order_id} → ${o.email} | ${e?.message || e}`);
    }
  }

  console.log(DRY_RUN ? "ℹ️ DRY-RUN terminé (aucun envoi)." : `\nRésumé : ${ok} envoyés • ${ko} échecs`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});