// types/supabase.types.ts

export type Json = any;

/* ───────── Suppliers ───────── */
export type SupplierRow = {
  [k: string]: any;
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  created_at: string | null;
  updated_at: string | null;
};
export type SupplierInsert = {
  name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};
export type SupplierUpdate = Partial<SupplierRow>;

/* ───────── Shops / Theme ───────── */
export type ShopThemeConfig = {
  template?: string;
  colors?: Record<string, string>;
  components?: string[];
  [key: string]: any;
};
export type PaymentProvider = "mollie" | "sogecommerce" | "stripe" | string;

export type ShopRow = {
  [k: string]: any;
  id: string;
  name: string;
  slug: string;
  supplier_id: string;

  template: string | null;
  theme_config: ShopThemeConfig | null;
  settings: Record<string, any> | null;

  created_at: string | null;
  updated_at: string | null;

  sender_name: string | null;
  sender_email: string | null;

  custom_domain: string | null;

  enable_second_pair_discount: boolean;
  whatsapp_link: string | null;
  logo_url: string | null;
  is_active: boolean | null;
  facebook_pixel_id: string | null;
  tiktok_pixel_id: string | null;
  owner_id: string | null;

  payment_provider: PaymentProvider;
  featured_product_id: string | null;
};
export type ShopInsert = {
  name: string;
  slug: string;
  supplier_id: string;
  custom_domain: string;
  payment_provider: PaymentProvider;
  template?: string;
  theme_config?: ShopThemeConfig | null;
  settings?: Record<string, any> | null;
  created_at?: string | null;
  updated_at?: string | null;
  sender_name?: string | null;
  sender_email?: string | null;
  enable_second_pair_discount?: boolean;
  whatsapp_link?: string | null;
  logo_url?: string | null;
  is_active?: boolean | null;
  facebook_pixel_id?: string | null;
  tiktok_pixel_id?: string | null;
  owner_id?: string | null;
  featured_product_id?: string | null;
};
export type ShopUpdate = Partial<ShopRow>;

/* ───────── Products ───────── */
export type ProductRow = {
  [k: string]: any;
  id: string;
  shop_id: string;
  name: string;
  description: string | null;
  price: number;
  old_price: number;
  price_flash?: number | null;
  flash_ends_at?: string | null;
  stock: number;
  image_url: string | null;
  is_active: boolean | null;
  is_best_seller?: boolean | null;
  review_count?: number | null;
  stars?: number | null;
  images?: any;
  colors?: any;
  sizes?: any;
  sizes_json?: any;
  bundles?: any;
  default_bundle?: string | null;
  category?: string | null;
  category_slug?: string | null;
  sub_category?: string | null;
  brand?: string | null;
  created_at: string | null;
  updated_at: string | null;
};
export type ProductInsert =
  Partial<ProductRow> &
  Pick<ProductRow, "shop_id" | "name" | "price" | "old_price" | "stock">;
export type ProductUpdate = Partial<ProductRow>;

/* ───────── Customers (étendu) ───────── */
export type CustomerRow = {
  [k: string]: any;
  id: string;
  email: string;
  name: string | null;
  created_at: string | null;
  first_name?: string | null;
  last_name?: string | null;
  address?: string | null;
  zip?: string | null;
  city?: string | null;
  country?: string | null;
  shop_id?: string | null;
};
export type CustomerInsert = {
  email: string;
  name?: string | null;
  created_at?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  address?: string | null;
  zip?: string | null;
  city?: string | null;
  country?: string | null;
  shop_id?: string | null;
};
export type CustomerUpdate = Partial<CustomerRow>;

/* ───────── Orders (étendu) ───────── */
export type OrderRow = {
  [k: string]: any;
  id: string;
  order_id: string;
  customer_id: string | null;
  shop_id: string;
  status: string;
  total: number | null;
  items_sold?: number | null;
  created_at: string | null;
  updated_at: string | null;
};
export type OrderInsert = {
  order_id: string;
  shop_id: string;
  customer_id?: string | null;
  status?: string;
  total?: number | null;
  items_sold?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
};
export type OrderUpdate = Partial<OrderRow>;

/* ───────── Order Items (étendu) ───────── */
export type OrderItemRow = {
  [k: string]: any;
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price: number; // €
  title_snapshot?: string | null;
  image_url_snapshot?: string | null;
  unit_price?: number | null;  // cents
  total_price?: number | null; // cents
  size?: string | null;
  category?: string | null;
};
export type OrderItemInsert = {
  order_id: string;
  product_id: string;
  quantity: number;
  price: number;
  title_snapshot?: string | null;
  image_url_snapshot?: string | null;
  unit_price?: number | null;
  total_price?: number | null;
  size?: string | null;
  category?: string | null;
};
export type OrderItemUpdate = Partial<OrderItemRow>;

/* ───────── Reviews ───────── */
export type ReviewRow = {
  [k: string]: any;
  id: string;
  product_id: string;
  customer_id: string | null;
  rating: number;
  comment: string | null;
  created_at: string | null;
};
export type ReviewInsert = Omit<ReviewRow, "id">;
export type ReviewUpdate = Partial<ReviewRow>;

/* ───────── Shop Stats ───────── */
export type ShopStatsRow = {
  [k: string]: any;
  id: string;
  shop_id: string;
  views: number;
  product_clicks: number;
  orders: number;
  date: string;
};
export type ShopStatsInsert = Omit<ShopStatsRow, "id">;
export type ShopStatsUpdate = Partial<ShopStatsRow>;

/* ───────── Media Assets ───────── */
export type MediaAssetRow = {
  [k: string]: any;
  id: string;
  shop_id: string;
  name: string;
  url: string;
  type: string;
  size: number;
  is_hero?: boolean | null;
  created_at: string | null;
  updated_at: string | null;
};
export type MediaAssetInsert = Omit<MediaAssetRow, "id">;
export type MediaAssetUpdate = Partial<MediaAssetRow>;

/* ───────── Shop Sections ───────── */
export type ShopSectionRow = {
  [k: string]: any;
  id: string;
  shop_id: string;
  type: string;
  content: any;
  position: number;
  created_at: string | null;
  updated_at: string | null;
};
export type ShopSectionInsert = Omit<ShopSectionRow, "id">;
export type ShopSectionUpdate = Partial<ShopSectionRow>;

/* ───────── Checkout Leads (étendu) ───────── */
export type CheckoutLeadRow = {
  [k: string]: any;
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  address: string | null;
  zip: string | null;
  city: string | null;
  country: string | null;

  created_at: string;
  order_id: string;
  status: string | null;
  shop_id: string | null;
  amount: number | null;
  custom_domain: string | null;
  shop_domain: string | null;
  phone: string | null;

  products: Json | null;

  last_reminder_sent_at: string | null;
  fbp: string | null;
  fbc: string | null;
  synced_to_pipedrive: boolean;
  reminders_count: number | null;
  promo_code: string | null;
  discount: number | null;
  currency: string | null;
  lead_created_at: string | null;
};
export type CheckoutLeadInsert =
  Partial<CheckoutLeadRow> &
  Pick<CheckoutLeadRow, "order_id" | "email">;
export type CheckoutLeadUpdate = Partial<CheckoutLeadRow>;

/* ───────── Events (legacy + normalisé) ───────── */
export type EventSessionRow = {
  [k: string]: any;
  id: string;
  event_id: string;
  categories?: Json | null;
  starts_at?: string | null;
  starts_at_label?: string | null;
  seatmap_url?: string | null;
  is_active?: boolean | null;
};
export type EventSessionInsert = Partial<EventSessionRow> & Pick<EventSessionRow, "event_id">;
export type EventSessionUpdate = Partial<EventSessionRow>;

export type EventSessionCategoryRow = {
  [k: string]: any;
  id: string;
  session_id: string;
  name: string;
  price: number;
  is_sold_out?: boolean | null;
  sold_out_message?: string | null;
};
export type EventSessionCategoryInsert = {
  session_id: string;
  name: string;
  price: number;
  is_sold_out?: boolean | null;
  sold_out_message?: string | null;
};
export type EventSessionCategoryUpdate = Partial<EventSessionCategoryRow>;

/* ───────── Pending order items ───────── */
export type PendingOrderItemRow = {
  [k: string]: any;
  id?: string;
  order_id: string;
  product_id?: string | null;
  title_snapshot?: string | null;
  image_url_snapshot?: string | null;
  size?: string | null;
  quantity?: number | null;
  unit_price?: number | null;  // €
  total_price?: number | null; // €
  category?: string | null;
};
export type PendingOrderItemInsert = PendingOrderItemRow;
export type PendingOrderItemUpdate = Partial<PendingOrderItemRow>;

/* ───────── Promo codes ───────── */
export type PromoCodeRow = {
  [k: string]: any;
  code: string;
  times_used: number | null;
};
export type PromoCodeInsert = Partial<PromoCodeRow> & Pick<PromoCodeRow, "code">;
export type PromoCodeUpdate = Partial<PromoCodeRow>;

/* ───────── Email opens ───────── */
export type EmailOpenRow = {
  [k: string]: any;
  id?: string;
  order_id: string;
  email: string;
  created_at?: string | null;
};
export type EmailOpenInsert = { order_id: string; email: string; created_at?: string | null };
export type EmailOpenUpdate = Partial<EmailOpenRow>;

/* ───────── Dashboard access ───────── */
export type DashboardAccessRow = {
  [k: string]: any;
  user_id: string;
  role: "admin" | "collaborateur" | string;
};
export type DashboardAccessInsert = DashboardAccessRow;
export type DashboardAccessUpdate = Partial<DashboardAccessRow>;

/* ───────── Collaborator invites ───────── */
export type CollaboratorInviteRow = {
  [k: string]: any;
  id?: string;
  email: string;
  role: "admin" | "collaborateur" | string;
  token: string;      // uuid
  invited_by: string; // uuid
  consumed: boolean;
  expires_at: string | null;
};
export type CollaboratorInviteInsert = Omit<CollaboratorInviteRow, "id">;
export type CollaboratorInviteUpdate = Partial<CollaboratorInviteRow>;

/* ───────── Supplier orders ───────── */
export type SupplierOrderRow = {
  [k: string]: any;
  order_id: string;
  supplier_id: string;
  status: string | null;
  created_at: string | null;
  updated_at: string | null;
};
export type SupplierOrderInsert = SupplierOrderRow;
export type SupplierOrderUpdate = Partial<SupplierOrderRow>;

/* ───────── Templates ───────── */
export type TemplateRow = {
  [k: string]: any;
  id?: string;
  slug: string;
  name: string;
  description?: string | null;
  preview: string;
  preview_mobile?: string | null;
  default_colors?: Json | null;
  default_fonts?: Json | null;
  default_components?: Json | null;
  gsap_presets?: Json | null;
  default_layout?: string | null;
  show_branding?: boolean | null;
  options?: Json | null;
  tags?: Json | null;
  seo_defaults?: Json | null;
  version?: number | null;
  is_active?: boolean | null;
  created_by?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};
export type TemplateInsert = TemplateRow;
export type TemplateUpdate = Partial<TemplateRow>;

/* ───────── Database shape ───────── */
export type Database = {
  public: {
    Tables: {
      suppliers: { Row: SupplierRow; Insert: SupplierInsert; Update: SupplierUpdate };
      shops: { Row: ShopRow; Insert: ShopInsert; Update: ShopUpdate };
      products: { Row: ProductRow; Insert: ProductInsert; Update: ProductUpdate };
      customers: { Row: CustomerRow; Insert: CustomerInsert; Update: CustomerUpdate };
      orders: { Row: OrderRow; Insert: OrderInsert; Update: OrderUpdate };
      order_items: { Row: OrderItemRow; Insert: OrderItemInsert; Update: OrderItemUpdate };
      reviews: { Row: ReviewRow; Insert: ReviewInsert; Update: ReviewUpdate };
      shop_stats: { Row: ShopStatsRow; Insert: ShopStatsInsert; Update: ShopStatsUpdate };
      media_assets: { Row: MediaAssetRow; Insert: MediaAssetInsert; Update: MediaAssetUpdate };
      shop_sections: { Row: ShopSectionRow; Insert: ShopSectionInsert; Update: ShopSectionUpdate };
      checkout_leads: { Row: CheckoutLeadRow; Insert: CheckoutLeadInsert; Update: CheckoutLeadUpdate };

      event_sessions: { Row: EventSessionRow; Insert: EventSessionInsert; Update: EventSessionUpdate };
      event_session_categories: { Row: EventSessionCategoryRow; Insert: EventSessionCategoryInsert; Update: EventSessionCategoryUpdate };
      pending_order_items: { Row: PendingOrderItemRow; Insert: PendingOrderItemInsert; Update: PendingOrderItemUpdate };
      promo_codes: { Row: PromoCodeRow; Insert: PromoCodeInsert; Update: PromoCodeUpdate };
      email_opens: { Row: EmailOpenRow; Insert: EmailOpenInsert; Update: EmailOpenUpdate };
      dashboard_access: { Row: DashboardAccessRow; Insert: DashboardAccessInsert; Update: DashboardAccessUpdate };
      collaborator_invites: { Row: CollaboratorInviteRow; Insert: CollaboratorInviteInsert; Update: CollaboratorInviteUpdate };
      supplier_orders: { Row: SupplierOrderRow; Insert: SupplierOrderInsert; Update: SupplierOrderUpdate };
      templates: { Row: TemplateRow; Insert: TemplateInsert; Update: TemplateUpdate };
    } & Record<string, { Row: any; Insert: any; Update: any }>; // ← Fallback anti-`never`
    Views: Record<string, never>;
    Functions: {
      get_full_order: { Args: { p_human_order_id: string }; Returns: any[] };
    };
    Enums: Record<string, never>;
  };
};

/* ───────── Helpers ───────── */
export type Supplier     = Database["public"]["Tables"]["suppliers"]["Row"];
export type Shop         = Database["public"]["Tables"]["shops"]["Row"];
export type Product      = Database["public"]["Tables"]["products"]["Row"];
export type Customer     = Database["public"]["Tables"]["customers"]["Row"];
export type Order        = Database["public"]["Tables"]["orders"]["Row"];
export type OrderItem    = Database["public"]["Tables"]["order_items"]["Row"];
export type Review       = Database["public"]["Tables"]["reviews"]["Row"];
export type ShopStats    = Database["public"]["Tables"]["shop_stats"]["Row"];
export type MediaAsset   = Database["public"]["Tables"]["media_assets"]["Row"];
export type ShopSection  = Database["public"]["Tables"]["shop_sections"]["Row"];
export type CheckoutLead = Database["public"]["Tables"]["checkout_leads"]["Row"];
