/* eslint-disable @typescript-eslint/no-explicit-any */
//lib/orders/view.ts
// Helpers “cents → €” utilisables côté serveur (e-mails) ou SSR
export const fmtEUR = (cents: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 })
    .format((Number.isFinite(cents) ? Math.round(cents) : 0) / 100);

export function humanizeLabel(raw?: string) {
  const s = (raw || "").trim();
  if (!s) return "";
  const up = s.toUpperCase();
  if (up.startsWith("CATEGORIE")) return s.replace(/^CATEGORIE/i, "Catégorie");
  if (up === "FOSSE") return "Fosse";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function unitPriceEuros(item: any): number {
  if (typeof item?.price_cents === "number") return item.price_cents / 100;
  if (typeof item?.unit_price === "number") return item.unit_price;
  if (typeof item?.price === "number") {
    const n = item.price;
    if (Number.isInteger(n) && n >= 1000) return n / 100;
    return n;
  }
  if (typeof item?.unit_amount === "number") return item.unit_amount / 100;
  return 0;
}
export const qtyOf = (item: any) => Number(item?.qty ?? item?.quantity ?? 1) || 1;

export type ViewLine = { id?: string; name: string; qty: number; unit: number };
export type ViewBlock = { sessionLabel?: string; lines: ViewLine[]; subtotal: number };
export type ViewGroup = {
  key: string; artist: string; image?: string | null; venue?: string; city?: string; when?: string;
  blocks: ViewBlock[]; total: number;
};

// Important : version “serveur” sans window/localStorage/sessionStorage
export function buildGroupsServer(orderItems: any[] = []): ViewGroup[] {
  const groups = new Map<string, ViewGroup>();

  const norm = (s?: string | null) =>
    (s || "").normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/\s+/g, " ").trim().toLowerCase();

  const SEP = " — ";
  const extract = (label?: string, fallback?: string) => {
    if (!label) return { artist: fallback, clean: undefined as string | undefined };
    const i = label.indexOf(SEP);
    if (i > 0) {
      const maybe = label.slice(0, i).trim();
      const clean = label.slice(i + SEP.length).trim();
      if (maybe && maybe.toLowerCase() !== (fallback || "").toLowerCase()) return { artist: maybe, clean };
    }
    return { artist: fallback, clean: label };
  };

  for (const raw of orderItems) {
    const isInsurance =
      raw?.id === "insurance" ||
      raw?.kind === "insurance" ||
      /assurance/i.test(raw?.title_snapshot || "") ||
      /assurance/i.test(raw?.name || "");

    let artist = isInsurance ? "Assurance" : (raw?.artist || raw?.title_snapshot || raw?.name || "").trim();
    const { artist: maybeArtist, clean } = extract(raw?.session_label, artist);
    artist = maybeArtist || artist || "Événement";

    const key = norm(artist || "Événement");
    if (!groups.has(key)) {
      groups.set(key, {
        key, artist, image: raw?.image_url_snapshot || raw?.image_url || raw?.image || null,
        venue: isInsurance ? undefined : (raw?.venue || raw?.venueName || ""),
        city: isInsurance ? undefined : (raw?.city || ""),
        when: isInsurance ? undefined : (clean || raw?.date_formatted || raw?.when),
        blocks: [], total: 0,
      });
    }
    const g = groups.get(key)!;

    const blockLabel = clean || raw?.session_label || raw?.date_formatted || undefined;
    let block = g.blocks.find((b) => (b.sessionLabel || "") === (blockLabel || ""));
    if (!block) {
      block = { sessionLabel: blockLabel, lines: [], subtotal: 0 };
      g.blocks.push(block);
    }

    const unit = unitPriceEuros(raw);
    const qty = qtyOf(raw);
    const name = isInsurance ? "Assurance annulation billetterie" : humanizeLabel(raw?.name || raw?.title_snapshot || "Billet");
    if (qty > 0 && unit > 0) {
      block.lines.push({ id: raw?.id, name, qty, unit });
      block.subtotal += unit * qty;
      g.total += unit * qty;
    }
  }

  return Array.from(groups.values());
}
