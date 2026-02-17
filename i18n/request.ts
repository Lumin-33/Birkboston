import { getRequestConfig as makeRequestConfig } from 'next-intl/server';
import { locales as SUPPORTED_LOCALES, defaultLocale as DEFAULT_LOCALE } from './config';

// Normalize any provided tag (e.g. "fr-FR") to a supported base tag (e.g. "fr").
function normalizeToSupported(tag?: string | null): string {
  const raw = (tag || '').toString();
  const base = raw.split('-')[0] || '';
  const candidates = [raw, base].filter(Boolean) as string[];
  for (const c of candidates) {
    if ((SUPPORTED_LOCALES as readonly string[]).includes(c)) return c;
  }
  return DEFAULT_LOCALE;
}

// Convenience named export (optional) if imported elsewhere
export async function getConfigForLocale(locale: string) {
  const l = normalizeToSupported(locale || DEFAULT_LOCALE);
  let messages: any = {};
  try {
    messages = (await import(`../messages/${l}.json`)).default;
  } catch (e) {
    console.error('[i18n] Failed to load messages for locale', l, e);
    // Fallback to default locale messages in production to avoid blank strings
    if (l !== DEFAULT_LOCALE) {
      try {
        messages = (await import(`../messages/${DEFAULT_LOCALE}.json`)).default;
      } catch (e2) {
        console.error('[i18n] Also failed to load default locale messages', DEFAULT_LOCALE, e2);
        messages = {};
      }
    } else {
      messages = {};
    }
  }
  return { locale: l, messages, timeZone: 'Europe/Paris' } as const;
}

// Default export required by next-intl for Server Components & server APIs
export default makeRequestConfig(async ({ locale }) => {
  const l = normalizeToSupported(locale || DEFAULT_LOCALE);
  let messages: any = {};
  try {
    messages = (await import(`../messages/${l}.json`)).default;
  } catch (e) {
    console.error('[i18n] Failed to load messages for locale', l, e);
    if (l !== DEFAULT_LOCALE) {
      try {
        messages = (await import(`../messages/${DEFAULT_LOCALE}.json`)).default;
      } catch (e2) {
        console.error('[i18n] Also failed to load default locale messages', DEFAULT_LOCALE, e2);
        messages = {};
      }
    } else {
      messages = {};
    }
  }
  return { locale: l, messages, timeZone: 'Europe/Paris' } as const;
});

// Back-compat: Some pages import { getRequestConfig } from '@/i18n/request'
// Provide a thin wrapper with the expected signature.
export async function getRequestConfig({ locale }: { locale: string }) {
  return getConfigForLocale(locale);
}
