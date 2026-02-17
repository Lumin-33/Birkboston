export type Database = {
  public: {
    Tables: {
      suppliers: {
        Row: {
          id: string;
          name: string;
          email: string;
          phone: string | null;
          address: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
      };
      shops: {
        Row: {
          logo_url: any;
          theme_config: {
            primaryColor: string | undefined;
            secondaryColor: string | undefined; template: string; colors: {}; components: string[]; 
};
          id: string;
          name: string;
          slug: string;
          supplier_id: string;
          template: string | null;
          settings: any;
          created_at: string | null;
          updated_at: string | null;
        };
      };
      products: {
        Row: {
          id: string;
          shop_id: string;
          name: string;
          description: string | null;
          price: number;
          old_price: number;
          stock: number;
          image_url: string | null;
          is_active: boolean | null;
          created_at: string | null;
          updated_at: string | null;
        };
      };
      customers: {
        Row: {
          id: string;
          email: string;
          name: string | null;
          created_at: string | null;
        };
      };
      orders: {
        Row: {
          id: string;
          customer_id: string | null;
          shop_id: string;
          status: string;
          total: number | null;
          created_at: string | null;
          updated_at: string | null;
        };
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string;
          quantity: number;
          price: number;
        };
      };
      reviews: {
        Row: {
          id: string;
          product_id: string;
          customer_id: string | null;
          rating: number;
          comment: string | null;
          created_at: string | null;
        };
      };
      shop_stats: {
        Row: {
          id: string;
          shop_id: string;
          views: number;
          product_clicks: number;
          orders: number;
          date: string;
        };
      };
      media_assets: {
        Row: {
          id: string;
          shop_id: string;
          name: string;
          url: string;
          type: string;
          size: number;
          created_at: string | null;
          updated_at: string | null;
        };
      };
      shop_sections: {
        Row: {
          id: string;
          shop_id: string;
          type: string;
          content: any;
          position: number;
          created_at: string | null;
          updated_at: string | null;
        };
      };
      checkout_leads: {
        Row: {
          id: string;
          email: string;
          first_name: string | null;
          last_name: string | null;
          address: string | null;
          zip: string | null;
          city: string | null;
          country: string | null;
          created_at: string | null;
          order_id: string;
          status: string | null;
          shop_id: string | null;
          amount: number | null;
          custom_domain: string | null;
          shop_domain: string | null;
          phone: string | null;
          products: Record<string, any> | null;
          promo_code?: string | null;  
        };
        Insert: {
          email: string;
          first_name?: string | null;
          last_name?: string | null;
          address?: string | null;
          zip?: string | null;
          city?: string | null;
          country?: string | null;
          order_id: string;
          status?: string | null;
          shop_id?: string | null;
          amount?: number | null;
          custom_domain?: string | null;
          shop_domain?: string | null;
          phone?: string | null;
          products?: Record<string, any> | null;
        };
        Update: {
          email?: string;
          first_name?: string | null;
          last_name?: string | null;
          address?: string | null;
          zip?: string | null;
          city?: string | null;
          country?: string | null;
          order_id?: string;
          status?: string | null;
          shop_id?: string | null;
          amount?: number | null;
          custom_domain?: string | null;
          shop_domain?: string | null;
          phone?: string | null;
          products?: Record<string, any> | null;
        };
      };
    };
  };
};

// Alias pratiques pour simplifier l'import
export type Shop = Database["public"]["Tables"]["shops"]["Row"];
export type Supplier = Database["public"]["Tables"]["suppliers"]["Row"];
export type Product = Database["public"]["Tables"]["products"]["Row"];
export type Customer = Database["public"]["Tables"]["customers"]["Row"];
export type Order = Database["public"]["Tables"]["orders"]["Row"];
export type OrderItem = Database["public"]["Tables"]["order_items"]["Row"];
export type Review = Database["public"]["Tables"]["reviews"]["Row"];
export type MediaAsset = Database["public"]["Tables"]["media_assets"]["Row"];
export type ShopSection = Database["public"]["Tables"]["shop_sections"]["Row"];
export type ShopStats = Database["public"]["Tables"]["shop_stats"]["Row"];
export type CheckoutLead = Database["public"]["Tables"]["checkout_leads"]["Row"];