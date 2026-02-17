// lib/email/build-eticket-from-products.ts
import type { TextLine } from "@/lib/email/templates/order-confirmation-eticket";

/** Utilitaires robustes pour parser le JSON "products" (string | any[]) */
function safeArr(v: any): any[] {
  if (Array.isArray(v)) return v;
  if (typeof v === "string") {
    try {
      const parsed = JSON.parse(v);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return v ? (Array.isArray(v) ? v : []) : [];
}

function toNumber(v: any): number | undefined {
  if (v == null) return undefined;
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : Number(v);
  return Number.isFinite(n) ? n : undefined;
}

/** Prix → euros (gère valeurs en centimes) */
function priceToEUR(v: any): number {
  const n = toNumber(v) ?? 0;
  // Heuristique: si > 1000 et entier → probablement des centimes
  if (Number.isInteger(n) && n >= 1000) return Math.round(n) / 100;
  return n;
}

function pick<T = string>(obj: any, keys: string[], isOK?: (x: any) => boolean): T | undefined {
  for (const k of keys) {
    const val = obj?.[k];
    if (val == null) continue;
    if (!isOK) return val as T;
    if (isOK(val)) return val as T;
  }
  return undefined;
}

function nonTrivialStr(v?: any) {
  const s = String(v ?? "").trim();
  if (!s) return false;
  const low = s.toLowerCase();
  // on évite des placeholders qui font peur
  if (low === "commande acces-concert" || low === "commande" || low === "order") return false;
  return s.length >= 3;
}

function looksInsurance(name?: string) {
  const s = String(name ?? "").toLowerCase();
  return /\b(assurance|insurance)\b/.test(s);
}

export type ParsedEticketFromProducts = {
  artist?: string;
  dateText?: string;
  venue?: string;
  seatmapUrl?: string | null;
  lines: TextLine[];          // prix en euros
  totalAmount: number;        // euros
  hasInsurance: boolean;
  insuranceAmount?: number;   // euros
};

export function buildEticketFromProducts(productsInput: any): ParsedEticketFromProducts {
  const products = safeArr(productsInput);

  // ---- Event meta agrégé sur l’ensemble des lignes ----
  // On prend la 1ère valeur "parlante" trouvée dans les champs connus.
  const artist =
    products.map((p) =>
      pick<string>(p, ["artist", "eventArtist", "event_name", "eventName", "title", "name"], nonTrivialStr)
    ).find(nonTrivialStr);

  const dateText =
    products.map((p) =>
      pick<string>(
        p,
        ["date_text", "dateText", "eventDateText", "sessionLabel", "session_label", "datetime", "date"],
        nonTrivialStr
      )
    ).find(nonTrivialStr);

  const venue =
    products.map((p) =>
      pick<string>(
        p,
        ["venue", "venue_name", "location", "place", "arena", "stadium", "cityVenue"],
        nonTrivialStr
      )
    ).find(nonTrivialStr);

  const seatmapUrl =
    products.map((p) =>
      pick<string>(p, ["seatmap_url", "seatmapUrl", "seatmap", "seatMap", "image_seatmap"], nonTrivialStr)
    ).find(nonTrivialStr) || null;

  // ---- Lignes billets / assurance ----
  const lines: TextLine[] = [];
  let hasInsurance = false;
  let insuranceAmount = 0;

  for (const item of products) {
    const qty = toNumber(pick(item, ["quantity", "qty"], (x) => Number(x) > 0)) ?? 1;
    const rawLabel =
      pick<string>(item, ["label", "category", "ticket_label", "ticketLabel"], nonTrivialStr) ||
      pick<string>(item, ["name", "title"], nonTrivialStr) ||
      "Billet";

    const unitPrice =
      priceToEUR(
        pick(item, ["unit_price", "unitPrice", "price", "amount", "unit_price_eur"], (x) => Number(x) >= 0)
      ) ?? 0;

    // Détection assurance (ligne séparée)
    if (looksInsurance(rawLabel)) {
      hasInsurance = true;
      insuranceAmount += unitPrice * qty;
      continue;
    }

    // Optionnel: regrouper par session si fournie à la source
    const sessionLabel =
      pick<string>(item, ["sessionLabel", "session_label", "dateText", "date_text"], nonTrivialStr) || undefined;

    lines.push({
      label: rawLabel,
      unitPrice,
      qty,
      sessionLabel,
    });
  }

  // Total = billets + assurance
  const totalFromLines = lines.reduce((n, l) => n + l.unitPrice * (l.qty || 0), 0);
  const totalAmount = totalFromLines + (hasInsurance ? insuranceAmount : 0);

  return {
    artist,
    dateText,
    venue,
    seatmapUrl,
    lines,
    totalAmount,
    hasInsurance,
    insuranceAmount: hasInsurance ? insuranceAmount : undefined,
  };
}
