// types/env.branding.d.ts
// Extend NodeJS.ProcessEnv for branding/multi-clone parameters
declare namespace NodeJS {
  interface ProcessEnv {
    // Public runtime (Next.js) theme/brand
    NEXT_PUBLIC_BRAND_PRIMARY?: string;
    NEXT_PUBLIC_BRAND_PRIMARY_HOVER?: string;
    NEXT_PUBLIC_BRAND_SECONDARY?: string;
    NEXT_PUBLIC_FACEBOOK_NAMESPACE?: string;
    NEXT_PUBLIC_TM_SHOP_SLUG?: string;

    // Server-side branding
    BRAND_NAME?: string; // e.g., "acces-concert"
    BRAND_DOMAIN?: string; // e.g., acces-concert.fr
    BRAND_LOGO_URL?: string; // absolute logo URL
    BRAND_LOGO_PATH?: string; // e.g., "/logo-acces-concert.svg"
    BRAND_EMAIL_SENDER?: string; // email sender address
    BRAND_PRIMARY_COLOR?: string;
    BRAND_PRIMARY_HOVER_COLOR?: string;
    BRAND_SECONDARY_COLOR?: string; // hex color for CTA buttons in emails / site secondary
    BRAND_FB_NAMESPACE?: string;
    BRAND_SHOP_SLUG?: string;

    // Base domain defaults
    DEFAULT_DOMAIN?: string; // e.g., acces-concert.fr
    TM_DOMAIN_REGEX?: string; // e.g., ^(acces-concert|tickets?master)\.fr$
  }
}
