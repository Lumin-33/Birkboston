// components/checkout/checkout-provider.tsx
"use client";
import { useEffect, useMemo, createContext, useContext, useState, useRef } from "react";
import { useCart } from "@/hooks/use-cart";
import { useRouter } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import { useTracking } from "@/lib/tracking/tracking-provider";

type CheckoutProviderProps = { shopId?: string; children: React.ReactNode };

export type CustomerInfo = {
  firstName: string; lastName: string; email: string; phone: string;
  address: string; city: string; postalCode: string; country: string;
};

const n = (v: any, d = 0) => (Number.isFinite(+v) ? +v : d);

// -------- Normalisation items (quelle que soit la source)
type RawItem = any;
type NormItem = {
  id: string;
  quantity: number;
  name?: string;
  image?: string;
  size?: string | number | null;
  brand?: string | null;
  category?: string | null;
  unitPrice: number;               // prix unitaire TTC en €
  pairsTotalNow?: number | null;   // total bundle (2 paires…) si déjà calculé au niveau item
  [x: string]: unknown;            // permet des champs additionnels sans casser les types ci-dessus
};

function pickUnitPrice(it: any): number {
  // essaye toutes les clés possibles (Drawer, checkout_cart, useCart, product…)
  const candidates = [
    it.item_price, it.price, it.unit_price,
    it?.product?.price_flash, it?.product?.price, it.price_flash
  ];
  for (const c of candidates) {
    const v = Number(c);
    if (Number.isFinite(v) && v >= 0) return v;
  }
  return 0;
}

function normalizeOne(it: RawItem): NormItem | null {
  const id = String(it?.product_id ?? it?.id ?? it?.variantId ?? it?.product?.id ?? "");
  if (!id) return null;
  const quantity = n(it?.quantity, 1);
  const name = it?.name ?? it?.title ?? it?.product?.name ?? "";
  const image =
    it?.image ??
    it?.image_url ??
    it?.product?.image_url ??
    (Array.isArray(it?.images) ? it.images[0] : undefined);
  const size = it?.size ?? it?.variantSize ?? null;
  const brand = it?.brand ?? it?.product?.brand ?? null;
  const category = it?.category ?? it?.sub_category ?? it?.product?.category ?? null;

  // cas bundle 2 paires : certains templates portent totalNow au niveau item
  const pairsTotalNow =
    it?.pairs?.prices?.totalNow != null ? Number(it.pairs.prices.totalNow) : null;

  return {
    id,
    quantity,
    name,
    image,
    size,
    brand,
    category,
    unitPrice: pickUnitPrice(it),
    pairsTotalNow,
  };
}

function normalizeArray(arr: RawItem[] | null | undefined): NormItem[] {
  if (!Array.isArray(arr)) return [];
  const out: NormItem[] = [];
  for (const it of arr) {
    const nIt = normalizeOne(it);
    if (nIt) out.push(nIt);
  }
  return out;
}

// –30% sur l’unité la moins chère parmi les unités non-bundle
function computeSecondPairDiscount(items: NormItem[]): number {
  const unitPrices: number[] = [];
  for (const it of items) {
    if (it.pairsTotalNow != null) continue; // les bundles ont déjà leur prix remisé
    for (let i = 0; i < n(it.quantity, 1); i++) unitPrices.push(n(it.unitPrice, 0));
  }
  if (unitPrices.length < 2) return 0;
  unitPrices.sort((a, b) => a - b);
  return Math.round(unitPrices[0] * 0.3 * 100) / 100;
}

function computeTotal(items: NormItem[], discount: number): number {
  const sum = items.reduce((acc, it) => {
    if (it.pairsTotalNow != null) return acc + n(it.pairsTotalNow, 0) * n(it.quantity, 1);
    return acc + n(it.unitPrice, 0) * n(it.quantity, 1);
  }, 0);
  return Math.max(0, sum - n(discount, 0));
}

// --------- Contexte
type CheckoutContextType = {
  shopId: string;
  cart: NormItem[];
  customerInfo: CustomerInfo | null;
  customer: CustomerInfo | null;
  customerEmail: string | null;
  step: number;
  setStep: (step: number) => void;
  total: number;
  discount: number;
  promoCode: string | null;
  isCartReady: boolean;
  isCartLoaded: boolean;
  addToCart: (...args: any[]) => void;
  removeFromCart: (...args: any[]) => void;
  updateQuantity: (id: string, quantity: number, color?: string, size?: string) => void;
  setCustomerInfo: (info: CustomerInfo) => void;
  nextStep: () => void;
  previousStep: () => void;
  clearCart: () => void;
  restoreCart: (products: Array<{
    product_id: string; quantity: number; color?: string; size?: string;
    price?: number; price_flash?: number; name?: string; image?: string;
    old_price?: number; sub_category?: string; flash_ends_at?: string | null;
  }>) => void;
  orderTrackingId: string;
  setOrderTrackingId: (id: string) => void;
};

const CheckoutContext = createContext<CheckoutContextType>({} as any);
export function useCheckout() { return useContext(CheckoutContext); }

export function CheckoutProvider({ children, shopId = "" }: CheckoutProviderProps) {
  const router = useRouter();
  const { trackEvent } = useTracking();
  const cartId = useRef(uuidv4()).current;

  const cartApi: any = useCart();
  const addItem    = cartApi.addItem    ?? cartApi.addToCart;
  const removeItem = cartApi.removeItem ?? cartApi.remove;
  const baseClear  = cartApi.clear      ?? cartApi.clearCart ?? (() => {});
  const updateQty  = cartApi.updateQty  ?? null;

  // ---- 1) Source A : hook useCart (normalisée)
  const cartFromHook: NormItem[] = useMemo(() => {
    const raw = Array.isArray(cartApi?.cart) ? cartApi.cart : (Array.isArray(cartApi?.items) ? cartApi.items : []);
    return normalizeArray(raw);
  }, [cartApi?.cart, cartApi?.items]);

  // ---- 2) Source B : localStorage.checkout_cart (normalisée)
  const [lsCart, setLsCart] = useState<NormItem[]>([]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = JSON.parse(localStorage.getItem("checkout_cart") || "[]");
      setLsCart(normalizeArray(raw));
    } catch {
      setLsCart([]);
    }
  }, []);

  // Écoute des changements externes (Drawer / autre onglet)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === "checkout_cart") {
        try {
          const next = JSON.parse(e.newValue || "[]");
          setLsCart(normalizeArray(next));
        } catch {
          setLsCart([]);
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Alimente checkout_cart si absent mais hook dispo (pont -> Checkout)
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const existing = JSON.parse(localStorage.getItem("checkout_cart") || "[]");
      const exists = Array.isArray(existing) && existing.length > 0;
      if (!exists && cartFromHook.length > 0) {
        const exportable = cartFromHook.map(i => ({
          id: i.id,
          product_id: i.id,
          name: i.name,
          image: i.image,
          size: i.size,
          brand: i.brand,
          category: i.category,
          quantity: i.quantity,
          price: i.unitPrice,
          item_price: i.unitPrice,
          pairs: i.pairsTotalNow != null ? { prices: { totalNow: i.pairsTotalNow } } : undefined,
        }));
        localStorage.setItem("checkout_cart", JSON.stringify(exportable));
        setLsCart(cartFromHook);
      }
    } catch {
      // no-op
    }
  }, [cartFromHook]);

  // ---- 3) Source effective (priorité au Drawer/localStorage s’il est non vide)
  const cart: NormItem[] = lsCart.length > 0 ? lsCart : cartFromHook;

  const [step, setStep] = useState(1);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);

  // orderTrackingId persistant
  const [orderTrackingId, setOrderTrackingId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const existing = localStorage.getItem("order_tracking_id");
      if (existing) return existing;
      const newId = uuidv4();
      localStorage.setItem("order_tracking_id", newId);
      return newId;
    }
    return "";
  });
  useEffect(() => {
    if (typeof window !== "undefined" && !orderTrackingId) {
      const existing = localStorage.getItem("order_tracking_id");
      if (existing) setOrderTrackingId(existing);
    }
  }, [orderTrackingId]);

  // promo depuis LS (accepte 2 clés pour compat)
  const [promoCode, setPromoCode] = useState<string | null>(null);
  useEffect(() => {
    if (typeof window !== "undefined") {
      const fromStorage = localStorage.getItem("checkout_promo_code") ?? localStorage.getItem("promo_code");
      setPromoCode(fromStorage ?? null);
    }
  }, [cart.length]);

  // Remise + Total calculés sur le panier *normalisé*
  const discount = useMemo(() => computeSecondPairDiscount(cart), [cart]);
  const total = useMemo(() => computeTotal(cart, discount), [cart, discount]);

  //Expose total côté autres flows (abandons…)
  // useEffect(() => {
  //   if (typeof window === "undefined") return;
  //   localStorage.setItem("checkout_total", String(total));
  // }, [total]);

  const isCartLoaded = true;
  const isCartReady = true;

  useEffect(() => {
    if (customerInfo) {
      localStorage.setItem("customerInfo", JSON.stringify(customerInfo));
      trackEvent("customer_info_updated", { cartId, email: customerInfo.email });
    }
  }, [customerInfo, trackEvent, cartId]);

  const updateQuantity = (id: string, quantity: number, color?: string, size?: string) => {
    if (quantity < 1) return;

    // Si le hook expose updateQty/lineId, on tente
    if (typeof updateQty === "function" && Array.isArray(cartApi?.items)) {
      const line = cartApi.items.find((l: any) =>
        (l.variantId === id || l.title === id || l.productId === id || l.id === id) &&
        (color ? l.variantLabel?.includes(color) : true) &&
        (size ? String(l.size) === String(size) : true)
      );
      if (line?.lineId) return updateQty(line.lineId, () => quantity);
    }

    // Fallback “vieux” flux : remove + re-add (si possible)
    removeItem?.(id, color, size);
    const existing = (cartApi?.items || cartApi?.cart || []).find(
      (i: any) => (i?.product?.id === id || i?.id === id) && (i?.color === color) && (String(i?.size) === String(size))
    );
    if (existing && addItem) addItem(existing.product ?? existing, quantity, existing.color, existing.size);
  };

  const clearCart = () => {
    baseClear?.();
    if (typeof window !== "undefined") {
      const newId = uuidv4();
      setOrderTrackingId(newId);
      localStorage.setItem("order_tracking_id", newId);
      localStorage.removeItem("current_order_id");
      localStorage.removeItem("checkout_cart");
      localStorage.removeItem("checkout_total");
    }
  };

  const nextStep = () => {
    if (step === 3) {
      trackEvent("order_completed", { cartId, total, items: cart });
      clearCart();
      localStorage.removeItem("customerInfo");
      setCustomerInfo(null);
      setStep(1);
      router.push(`/merci?order=${orderTrackingId}`);
      return;
    }
    setStep((s) => s + 1);
    trackEvent("checkout_step", { cartId, step: step + 1 });
  };
  const previousStep = () => setStep((s) => Math.max(1, s - 1));

  const restoreCart = (products: Array<{
    product_id: string; quantity: number; color?: string; size?: string;
    price?: number; price_flash?: number; name?: string; image?: string;
    old_price?: number; sub_category?: string; flash_ends_at?: string | null;
  }>) => {
    clearCart();
    products.forEach((p) => {
      addItem?.(
        {
          id: p.product_id,
          price: typeof p.price === "number" ? p.price : 0,
          price_flash: typeof p.price_flash === "number" ? p.price_flash : null,
          flash_ends_at: p.flash_ends_at ?? null,
          name: p.name ?? "",
          images: p.image ? [p.image] : [],
          old_price: p.old_price ?? undefined,
          sub_category: p.sub_category ?? undefined,
        },
        p.quantity,
        p.color,
        p.size
      );
    });
    setStep(1);
  };

  return (
    <CheckoutContext.Provider
      value={{
        cart,
        customerInfo,
        customer: customerInfo,
        customerEmail: customerInfo?.email || null,
        step,
        setStep,
        total,
        discount,
        promoCode,
        isCartReady,
        isCartLoaded,
        addToCart: addItem,
        removeFromCart: removeItem,
        updateQuantity,
        setCustomerInfo,
        nextStep,
        previousStep,
        clearCart,
        restoreCart,
        shopId,
        orderTrackingId,
        setOrderTrackingId,
      }}
    >
      {children}
    </CheckoutContext.Provider>
  );
}
