// next-intl.config.js
// Self-contained JS config used by the next-intl plugin
module.exports = {
  locales: ['fr', 'en', 'es','de','it'],
  defaultLocale: 'fr',
  // Use 'as-needed' so non-localized system routes like "/dashboard" don't get
  // treated as a language tag by the Next Intl plugin.
  localePrefix: 'as-needed'
};
