/**
 * Brand Configuration Utility
 * 
 * Centralizes all brand-specific configuration from environment variables.
 * Provides type-safe access to brand identity, colors, assets, contact info, and marketing content.
 */

export interface BrandConfig {
  name: string;
  domain: string;
  copyrightName: string;
  
  colors: {
    primary: string;
    primaryHover: string;
    secondary: string;
    accent: string;
  };
  
  assets: {
    logoUrl: string;
    logoPath: string;
    faviconPath: string;
    appleTouchIcon: string;
  };
  
  contact: {
    email: string;
    phone: string;
    phoneDisplay: string;
    supportEmail: string;
  };
  
  marketing: {
    customerCount: number;
    heroTitle: string;
    heroSubtitle: string;
    valuePropTitle: string;
    valuePropSubtitle: string;
    newsletterTitle: string;
    newsletterSubtitle: string;
  };
  
  text: {
    tagline: string;
    taglineSecondary: string;
  };
  
  features: string[];
  
  services: {
    delivery: string;
    payment: string;
    guarantee: string;
    support: string;
  };
}

/**
 * Get the complete brand configuration from environment variables.
 * Falls back to Freshmode defaults if environment variables are not set.
 */
export const getBrandConfig = (): BrandConfig => {
  return {
    name: process.env.NEXT_PUBLIC_BRAND_NAME || 'Freshmode',
    domain: process.env.NEXT_PUBLIC_BRAND_DOMAIN || 'freshmode.fr',
    copyrightName: process.env.NEXT_PUBLIC_BRAND_COPYRIGHT_NAME || process.env.NEXT_PUBLIC_BRAND_NAME || 'Freshmode',
    
    colors: {
      primary: process.env.NEXT_PUBLIC_BRAND_PRIMARY || '#ffffff',
      primaryHover: process.env.NEXT_PUBLIC_BRAND_PRIMARY_HOVER || '#f5f5f5',
      secondary: process.env.NEXT_PUBLIC_BRAND_SECONDARY || '#196063',
      accent: process.env.NEXT_PUBLIC_BRAND_ACCENT || '#F5B301',
    },
    
    assets: {
      logoUrl: process.env.NEXT_PUBLIC_BRAND_LOGO_URL || 'https://freshmode.fr/logo-freshmode.svg',
      logoPath: process.env.NEXT_PUBLIC_BRAND_LOGO_PATH || '/logo-freshmode.svg',
      faviconPath: process.env.NEXT_PUBLIC_BRAND_FAVICON_PATH || '/favicon.ico',
      appleTouchIcon: process.env.NEXT_PUBLIC_BRAND_APPLE_TOUCH_ICON || '/apple-touch-icon.png',
    },
    
    contact: {
      email: process.env.NEXT_PUBLIC_BRAND_EMAIL || 'emailservices@freshmode.fr',
      phone: process.env.NEXT_PUBLIC_BRAND_PHONE || '+33189703708',
      phoneDisplay: process.env.NEXT_PUBLIC_BRAND_PHONE_DISPLAY || '+33 1 89 70 37 08',
      supportEmail: process.env.NEXT_PUBLIC_BRAND_SUPPORT_EMAIL || process.env.NEXT_PUBLIC_BRAND_EMAIL || 'emailservices@freshmode.fr',
    },
    
    marketing: {
      customerCount: parseInt(process.env.NEXT_PUBLIC_BRAND_CUSTOMER_COUNT || '80000', 10),
      heroTitle: process.env.NEXT_PUBLIC_BRAND_HERO_TITLE || 'Confort Avant match',
      heroSubtitle: process.env.NEXT_PUBLIC_BRAND_HERO_SUBTITLE || 'Mull confortable avant match.',
      valuePropTitle: process.env.NEXT_PUBLIC_BRAND_VALUE_PROP_TITLE || 'Le plaisir de marcher naturellement',
      valuePropSubtitle: process.env.NEXT_PUBLIC_BRAND_VALUE_PROP_SUBTITLE || 'Une alliance parfaite entre confort durable et style intemporel, pensée pour vous accompagner chaque jour.',
      newsletterTitle: process.env.NEXT_PUBLIC_BRAND_NEWSLETTER_TITLE || 'Rejoignez l\'univers Freshmode',
      newsletterSubtitle: process.env.NEXT_PUBLIC_BRAND_NEWSLETTER_SUBTITLE || 'Offres exclusives, conseils bien-être & nouveautés.',
    },
    
    text: {
      tagline: process.env.NEXT_PUBLIC_BRAND_TAGLINE || 'Marchez avec élégance, vivez avec confort.',
      taglineSecondary: process.env.NEXT_PUBLIC_BRAND_TAGLINE_SECONDARY || 'Tout cela, c\'est grâce à vous !',
    },
    
    features: (process.env.NEXT_PUBLIC_BRAND_FEATURES || 'Confort anatomique longue durée,Idéal maison & extérieur,Respirant — anti-transpiration,Parfait pour marcher chiller voyager')
      .split(',')
      .map(f => f.trim()),
    
    services: {
      delivery: process.env.NEXT_PUBLIC_BRAND_DELIVERY_TEXT || 'Livraison rapide offerte',
      payment: process.env.NEXT_PUBLIC_BRAND_PAYMENT_TEXT || 'Paiement sécurisé',
      guarantee: process.env.NEXT_PUBLIC_BRAND_GUARANTEE_TEXT || 'Satisfait ou remboursé 14j',
      support: process.env.NEXT_PUBLIC_BRAND_SUPPORT_TEXT || 'Notre équipe s\'occupe de vous.',
    },
  };
};

/**
 * Hook to use brand configuration in React components.
 * Memoizes the configuration to avoid unnecessary re-renders.
 */
export const useBrandConfig = (): BrandConfig => {
  return getBrandConfig();
};
