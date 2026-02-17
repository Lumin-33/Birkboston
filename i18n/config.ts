// i18n/config.ts

// Nommés (utilisés par le middleware, etc.)
export const locales = ['fr', 'en', 'es','de','it'] as const;
export type Locale = typeof locales[number];
export const defaultLocale: Locale = 'fr';

// ⚠️ Export par défaut requis par `next-intl/config`
// Utilisé côté runtime (client/server) pour connaître locales & defaultLocale.
const runtimeConfig = {
  locales: Array.from(locales), // -> string[]
  defaultLocale,
  // Utilise le préfixe de langue seulement quand nécessaire pour éviter
  // que des segments comme "/dashboard" soient interprétés comme une locale.
  localePrefix: 'as-needed' as const
};

export default runtimeConfig;
