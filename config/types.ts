export interface BrandingConfig {
  name: string;
  description: string;
  domain: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    chart: {
      1: string;
      2: string;
      3: string;
      4: string;
      5: string;
    }
  };
  social: {
    facebook: string;
    twitter: string;
    instagram: string;
    linkedin: string;
  };
  support: {
    email: string;
    phone: string;
    hours: string;
  };
  legal: {
    company: string;
    address: string;
    registration: string;
    vatNumber: string;
  };
}