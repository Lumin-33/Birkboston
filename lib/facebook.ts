//lib/facebook.ts
export interface ProductEventBase {
  id: string;
  name: string;
  price: number;
  quantity?: number;
  category?: string;
  brand?: string;
  eventID?: string; // PATCH: pour ViewContent direct
}

// Patch béton : fbp toujours présent, même en navigation privée ou cookies refusés
export const getFbp = (): string | undefined => {
  if (typeof window === "undefined") return undefined;
  let fbp =
    document.cookie
      .split("; ")
      .find((row) => row.startsWith("_fbp="))
      ?.split("=")[1] || undefined;
  if (!fbp) {
    // Format officiel Meta : fb.{timestamp}.{random}
    fbp = `fb.${Math.floor(Date.now() / 1000)}.${Math.random().toString().slice(2, 18)}`;
    document.cookie = `_fbp=${fbp}; path=/; SameSite=Lax; Secure`;
  }
  return fbp;
};

export const getFbc = (): string | undefined => {
  if (typeof window === "undefined") return undefined;
  const fbcMatch = document.cookie.match(/_fbc=([^;]+)/);
  if (fbcMatch) return fbcMatch[1];
  return undefined;
};

export const getTestCode = (): string | null => {
  if (typeof window === "undefined") return null;
  const fromUrl = new URLSearchParams(window.location.search).get("test_event_code");
  const fromLocal = localStorage.getItem("fb-test-event-code");
  if (fromUrl) {
    localStorage.setItem("fb-test-event-code", fromUrl);
    return fromUrl;
  }
  return fromLocal;
};

const injectTestCode = (payload: Record<string, any>) => {
  const code = getTestCode();
  return code ? { ...payload, test_event_code: code } : payload;
};

// 👉 AddToCart
export function trackAddToCart(event: {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category?: string;
  eventID?: string; // PATCH
}) {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    const urlTestCode = new URLSearchParams(window.location.search).get("test_event_code");
    if (urlTestCode) {
      localStorage.setItem("fb-test-event-code", urlTestCode);
    }

    const payload = injectTestCode({
      content_ids: [event.id],
      content_name: event.name,
      content_type: "product",
      value: event.price * event.quantity,
      currency: "EUR",
      contents: [{
        id: event.id,
        quantity: event.quantity,
        item_price: event.price,
        content_category: event.category,
      }],
      num_items: event.quantity,
      content_category: event.category,
      ...(event.eventID ? { eventID: event.eventID } : {}),
    });

    (window.fbq as any)("track", "AddToCart", payload);
    console.log("📦 FB Pixel AddToCart envoyé", payload);
  }
}

// 👉 Purchase
export interface PurchaseEvent {
  orderId: string;
  total: number;
  items: Array<{
    id: string;
    quantity: number;
    item_price: number;
    name?: string;
    category?: string;
    brand?: string;
  }>;
  email?: string;
  phone?: string;
  eventID?: string; // PATCH
}

export function trackPurchase(event: PurchaseEvent) {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    const payload = injectTestCode({
      content_ids: event.items.map(i => i.id).filter(Boolean),
      content_type: "product",
      value: event.total,
      currency: "EUR",
      contents: event.items.map(i => ({
        id: i.id,
        quantity: i.quantity,
        item_price: i.item_price,
        content_name: i.name,
        content_category: i.category,
        content_brand: i.brand,
      })),
      num_items: event.items.reduce((sum, i) => sum + i.quantity, 0),
      order_id: event.orderId,
      em: event.email,
      ph: event.phone,
      ...(event.eventID ? { eventID: event.eventID } : {}),
    });

    (window.fbq as any)("track", "Purchase", payload);
    console.log("🛒 FB Pixel Purchase envoyé", payload);
  }
}

// 👉 ViewContent
export function trackViewContent(event: ProductEventBase) {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    const payload = injectTestCode({
      content_ids: [event.id],
      content_type: "product",
      content_name: event.name,
      value: event.price,
      currency: "EUR",
      contents: [
        {
          id: event.id,
          item_price: event.price,
          content_name: event.name,
          content_category: event.category,
          content_brand: event.brand,
        },
      ],
      content_category: event.category,
      content_brand: event.brand,
      ...(event.eventID ? { eventID: event.eventID } : {}),
    });

    (window.fbq as any)("track", "ViewContent", payload);
    console.log("👁️ FB Pixel ViewContent envoyé", payload);
  }
}

// 👉 InitiateCheckout
export interface InitiateCheckoutEvent {
  items: Array<{
    id: string;
    quantity: number;
    item_price: number;
    name?: string;
    category?: string;
    brand?: string;
  }>;
  total: number;
  currency?: string;
  email?: string;
  phone?: string;
  num_items?: number;
  content_name?: string;
  content_category?: string;
  content_ids?: string[];
  content_type?: string;
  orderId?: string;
  eventID?: string; // PATCH
}

export function trackInitiateCheckout(event: InitiateCheckoutEvent) {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    const payload = injectTestCode({
      content_ids: event.items.map(i => i.id).filter(Boolean),
      content_type: "product",
      value: event.total,
      currency: event.currency || "EUR",
      contents: event.items.map(i => ({
        id: i.id,
        quantity: i.quantity,
        item_price: i.item_price,
        content_name: i.name,
        content_category: i.category,
        content_brand: i.brand,
      })),
      num_items: event.num_items || event.items.reduce((sum, i) => sum + i.quantity, 0),
      content_category: event.items[0]?.category,
      content_brand: event.items[0]?.brand,
      em: event.email,
      ph: event.phone,
      order_id: event.orderId,
      ...(event.eventID ? { eventID: event.eventID } : {}),
    });

    (window.fbq as any)("track", "InitiateCheckout", payload);
    console.log("🚀 FB Pixel InitiateCheckout envoyé", payload);
  }
}
