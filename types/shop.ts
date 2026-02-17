// types/shop.ts

export type Shop = {
  id: string;
  name: string;
  slug: string;
  supplier_id: string;
  template?: string;
  settings?: any;
  created_at?: string;
  updated_at?: string;
  sender_name?: string;
  sender_email?: string;
  custom_domain: string;
  enable_second_pair_discount: boolean;
  whatsapp_link?: string;
  logo_url?: string | null;   // <----- AJOUT ICI !
};
