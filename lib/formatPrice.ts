// lib/formatPrice.ts

type FormatPriceOptions = {
  locale?: string;                 // ex: 'fr-FR'
  currency?: string;               // code ISO 'EUR', 'USD', etc.
  minimumFractionDigits?: number;  // défaut: 0
  maximumFractionDigits?: number;  // défaut: 0
};

// petite aide pour coercer proprement
const toNumber = (v: unknown, d = 0): number => {
  const n = typeof v === 'string' ? Number(v) : (v as number);
  return Number.isFinite(n) ? (n as number) : d;
};

// map basique symbole → code ISO (au cas où on passe '€', '$', '£')
const symbolToCode = (s?: string): string | undefined => {
  if (!s) return;
  const t = s.trim();
  if (/^[A-Za-z]{3}$/.test(t)) return t.toUpperCase(); // déjà un code ISO
  if (t === '€') return 'EUR';
  if (t === '$') return 'USD';
  if (t === '£') return 'GBP';
  return undefined;
};

/**
 * formatPrice(value, currencyOrOptions?)
 *
 * Back-compatible:
 *  - formatPrice(12345)                      → "12 345,00 €" (selon locale)
 *  - formatPrice(12345, 'EUR')               → "12 345 €"
 *  - formatPrice(12345, '€')                 → "12 345 €"
 *  - formatPrice(12345, { currency:'USD' })  → "$12,345"
 */
export function formatPrice(
  value: unknown,
  currencyOrOptions?: string | FormatPriceOptions
): string {
  const amount = toNumber(value, 0);

  // Defaults
  let locale = 'fr-FR';
  let currency = 'EUR';
  let minimumFractionDigits = 0;
  let maximumFractionDigits = 0;

  if (typeof currencyOrOptions === 'string') {
    // 2e argument passé en string (symbole ou code)
    currency = symbolToCode(currencyOrOptions) ?? 'EUR';
  } else if (currencyOrOptions && typeof currencyOrOptions === 'object') {
    locale = currencyOrOptions.locale ?? locale;
    currency = currencyOrOptions.currency
      ? symbolToCode(currencyOrOptions.currency) ?? currency
      : currency;
    if (typeof currencyOrOptions.minimumFractionDigits === 'number') {
      minimumFractionDigits = currencyOrOptions.minimumFractionDigits;
    }
    if (typeof currencyOrOptions.maximumFractionDigits === 'number') {
      maximumFractionDigits = currencyOrOptions.maximumFractionDigits;
    }
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits,
      maximumFractionDigits,
    }).format(amount);
  } catch {
    // Fallback ultra-simple si Intl échoue
    const sep = locale.startsWith('fr') ? ' ' : ',';
    return `${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, sep)} ${currency}`;
  }
}

export default formatPrice;
