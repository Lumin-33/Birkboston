import branding from '@/config/branding';

export function getBrandingConfig() {
  return branding;
}

export function getMetadata() {
  return {
    title: branding.name,
    description: branding.description,
    openGraph: {
      title: branding.name,
      description: branding.description,
      siteName: branding.name,
    },
    twitter: {
      title: branding.name,
      description: branding.description,
    },
  };
}

export function getSocialLinks() {
  return branding.social;
}

export function getSupportInfo() {
  return branding.support;
}

export function getLegalInfo() {
  return branding.legal;
}