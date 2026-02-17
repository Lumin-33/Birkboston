// types/create-shop.ts

export interface Template {
  slug: string;
  name: string;
  description?: string;                     // rendu optionnel
  preview: string;
  default_colors: Record<string, string>;
  default_components: string[];
}

export interface FormState {
  name: string;
  slug: string;
  template: string;
  colors: Record<string, string>;
  components: string[];
  payment_provider: string;
  templateObj: Template | null;
  custom_domain?: string; // ✅ NOUVEAU
}
