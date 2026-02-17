// components/checkout/customer-step.tsx
"use client";

import { useRouter, usePathname } from "next/navigation";
import { LuxuryToast } from "@/components/ui/LuxuryToast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import type { Customer } from "@/types/customer";
import { useTracking } from "@/lib/tracking/tracking-provider";
import { getFbCookies } from "@/lib/tracking/fb-cookies";
import { trackInitiateCheckout } from "@/lib/facebook";
import { CheckCircle2, Banknote, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import { useCheckout } from "./checkout-provider";
import { useEffect, useMemo, useState } from "react";
import PaymentMethods from "../payment-methods";
import { getTestEventCode } from "@/lib/facebook/test-event-code";
import FourInstallments from "../products/FourInstallments";
import AvisClientStickyToast from "../home/AvisClientStickyToast";
import { nanoid } from "nanoid/non-secure";
import TrustSection, { TrustReview } from "../home/TrustSection";

// --- Hook boutique optionnel (safe require)
let safeUseShopConfig: any = null;
try {
  safeUseShopConfig = require("@/hooks/use-shop-config").useShopConfig;
} catch { }

const useShopConfigSafe =
  safeUseShopConfig ||
  ((slug?: string) => ({
    config: null as any,
    isLoading: false,
    isError: null,
    mutate: () => { },
  }));

// ---------- Validation ----------
const customerFormSchema = z.object({
  firstName: z.string().min(2, "Le prénom est requis"),
  lastName: z.string().min(2, "Le nom est requis"),
  email: z.string().email("Email invalide"),
  phone: z.string().min(6, "Numéro invalide"),
  address: z.string().min(5, "L'adresse est requise"),
  city: z.string().min(2, "La ville est requise"),
  postalCode: z.string().min(3, "Code postal invalide"),
  country: z.string().min(2, "Le pays est requis"),
});

// ---------- Helpers ----------
const genOrderId = (shopPrefix?: string) => {
  let prefix = (shopPrefix || "shop").toUpperCase();
  // Mapping court demandé
  if (prefix === "FRESHMODE" || prefix === "SOLENA") prefix = "FM";
  return `${prefix}-${Date.now().toString(36)}-${nanoid(4)}`;
};

const RESERVED_SLUGS = new Set([
  "checkout",
  "cart",
  "home",
  "products",
  "categories",
  "landing",
  "merci",
  "privacy-policy",
  "refund-policy",
  "shipping-policy",
  "terms",
  "contact",
  "videos",
  "billing",
  "supplier",
  "fake",
  "preview",
  "error",
  "not-found",
]);

// 🔥 Normalisation produit enrichie
function normalizeItem(item: any) {
  return {
    id: item.product_id || item.id || `tmp-${nanoid(6)}`,
    name: item.name || "Produit",
    brand: item.brand || "Generic",
    category: item.category || "other",
    size: item.size ?? null,
    image: item.image || item.image_url || null,
    quantity: Number(item.quantity) > 0 ? Number(item.quantity) : 1,

    unit_price: (() => {
      if (item?.pairs?.prices?.totalNow != null) return Number(item.pairs.prices.totalNow);
      if (Number.isFinite(Number(item.item_price))) return Number(item.item_price);
      if (Number.isFinite(Number(item.price))) return Number(item.price);
      return 0;
    })(),

    // 🟢 Nouveaux champs
    variant_id: item.variantId ?? item.variant_id ?? null,
    variant_label: item.variantLabel ?? item.variant_label ?? null,
    color: item.color ?? null,
    pairs: item.pairs ?? null,
  };
}

export type CustomerStepProps = {
  customer: Customer | null;
  setCustomer: (info: Customer) => void;
  nextStep: () => void;
  previousStep: () => void;
  total: number;
  discount?: number;
  promoCode?: string;
  locale: string;
};

export function CustomerStep({
  customer,
  setCustomer,
  previousStep,
  total,
  discount = 0,
  promoCode = "",
  nextStep,
  locale,
}: CustomerStepProps) {
  const router = useRouter();
  const pathname = usePathname() || "/fr";
  const { shopId } = useCheckout();
  const { trackEvent } = useTracking();
  const [loadingPay, setLoadingPay] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "" });

  const [shopMeta, setShopMeta] = useState<{
    slug?: string;
    custom_domain?: string;
    name?: string;
  }>({});

  const seg = useMemo(() => pathname.split("/").filter(Boolean), [pathname]);
  const maybeSlug = seg.includes("preview") ? seg[2] : seg[1];
  const hintSlug = useMemo(
    () => (maybeSlug && !RESERVED_SLUGS.has(maybeSlug) ? maybeSlug : undefined),
    [maybeSlug]
  );

  const LOCALES = new Set(["fr", "en", "de", "es", "it", "pt", "nl"]);
  const rawFromProp = (locale || "").toLowerCase();
  const rawFromUrl = (seg[0] || "fr").toLowerCase();
  const safeLocale = LOCALES.has(rawFromProp)
    ? rawFromProp
    : LOCALES.has(rawFromUrl)
      ? rawFromUrl
      : "fr";

  const isSolena = useMemo(() => {
    const slug = (shopMeta.slug || "").toLowerCase();
    if (slug === "solena") return true;
    if (typeof window !== "undefined") {
      const host = window.location.hostname.toLowerCase();
      return host.includes("solena");
    }
    return false;
  }, [shopMeta.slug]);

  const { config } = useShopConfigSafe(hintSlug);

  useEffect(() => {
    if (hintSlug && !shopMeta.slug) {
      setShopMeta((s) => ({ ...s, slug: hintSlug }));
    }
  }, [hintSlug]);

  useEffect(() => {
    if (config?.shop) {
      setShopMeta((s) => ({
        slug: config.shop.slug || s.slug,
        custom_domain: config.shop.custom_domain || s.custom_domain,
        name: config.shop.name || s.name,
      }));
    }
  }, [config?.shop?.slug, config?.shop?.custom_domain, config?.shop?.name]);

  useEffect(() => {
    let aborted = false;
    (async () => {
      if (!shopId) return;
      try {
        const r = await fetch(`/api/shops/${shopId}`, { cache: "no-store" });
        if (!r.ok) return;
        const shop = await r.json();
        if (aborted || !shop) return;
        setShopMeta((s) => ({
          slug: shop?.slug || s.slug,
          custom_domain: shop?.custom_domain || s.custom_domain,
          name: shop?.name || s.name,
        }));
      } catch { }
    })();
    return () => {
      aborted = true;
    };
  }, [shopId]);

  const shopName: string =
    shopMeta.name ||
    (typeof window !== "undefined"
      ? window.location.hostname.split(".")[0] || "Votre boutique"
      : "Votre boutique");

  const form = useForm<Customer>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: customer || {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      postalCode: "",
      country: "",
    },
    mode: "onChange",
  });

  // ----- Panier (sauvé par CartDrawerMount)
  const rawCart =
    typeof window !== "undefined" ? window.localStorage.getItem("checkout_cart") : null;
  let parsedProducts: any[] = [];
  try {
    if (rawCart) parsedProducts = JSON.parse(rawCart);
    if (!Array.isArray(parsedProducts)) parsedProducts = [];
  } catch {
    parsedProducts = [];
  }

  // ---------- Enregistre le lead ----------
  const handleRegisterLead = async () => {
    const valid = await form.trigger();
    if (!valid) return null;

    const data = form.getValues();
    setCustomer(data);

    let orderId = localStorage.getItem("current_order_id");
    if (!orderId) {
      const prefix = (shopMeta.slug || shopMeta.name || "shop")
        .toString()
        .replace(/[^a-z0-9]/gi, "")
        .slice(0, 10);
      orderId = genOrderId(prefix);
      localStorage.setItem("current_order_id", orderId);
    }

    localStorage.setItem("customerInfo", JSON.stringify(data));
    localStorage.setItem("checkout_total", String(total));

    let products: any[] = [];
    try {
      const cart = window.localStorage.getItem("checkout_cart");
      products = cart ? JSON.parse(cart) : [];
      if (!Array.isArray(products)) products = [];
    } catch {
      products = [];
    }

    // 🔥 Normalise tous les produits
    products = products.map(normalizeItem);
    console.log("📦 Produits envoyés:", products);

    const { fbp, fbc } = (await getFbCookies?.()) || {};

    const res = await fetch("/api/quick-signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopName,
        shopSlug: shopMeta.slug,
        shopDomain: shopMeta.custom_domain,
        shop_id: shopId,
        ...data,
        orderId,
        amount: total,
        products,
        fbp,
        fbc,
      }),
    });

    if (res.status === 409) {
      const newOrderId = genOrderId(shopMeta.slug || "shop");
      localStorage.setItem("current_order_id", newOrderId);
      const url = new URL(window.location.href);
      url.searchParams.set("order", newOrderId);
      window.history.replaceState(null, "", url.toString());
      setToast({ show: true, message: "Un nouvel identifiant commande a été généré." });
      setTimeout(() => setToast({ show: false, message: "" }), 3000);
      return null;
    }

    // pending items — 1 POST par ligne
    if (products.length && orderId) {
      for (const item of products) {
        await fetch("/api/pending-order-item", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            order_id: orderId,
            product_id: item.id,
            product_name: item.name,
            size: item.size,
            image_url_snapshot: item.image,
            title_snapshot: item.name,
            quantity: item.quantity,
            unit_price: item.unit_price,
            total_price: item.unit_price * item.quantity,
            category: item.category,

            // 🟢 Champs supplémentaires
            variant_id: item.variant_id,
            variant_label: item.variant_label,
            color: item.color,
            pairs: item.pairs,
          }),
        });
      }
    }

    if (!res.ok) return null;

    // --- Tracking FB & CAPI
    const event_id = orderId;
    const content_ids = products.map((p) => p.id);
    const content_name = products[0]?.name || "";
    const content_category = products[0]?.category || "";
    const num_items = products.reduce((s, p) => s + (p.quantity ?? 1), 0);

    trackInitiateCheckout({
      items: products.map((item: any) => ({
        id: item.id,
        quantity: item.quantity,
        item_price: item.unit_price,
        name: item.name,
        category: item.category,
        brand: item.brand,
        size: item.size,
      })),
      total,
      currency: "EUR",
      email: data.email,
      phone: data.phone,
      num_items,
      orderId,
    });
    console.log("[CHECKOUT][FB-COOKIES]", await getFbCookies?.());

    try {
      await fetch("/api/fb-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventName: "InitiateCheckout",
          event_id,
          orderId,
          value: total,
          currency: "EUR",
          email: data.email,
          phone: data.phone,
          firstName: data.firstName,
          lastName: data.lastName,
          city: data.city,
          zip: data.postalCode,
          country: data.country,
          content_ids,
          content_name,
          content_category,
          num_items,
          content_type: "product",
          test_event_code: getTestEventCode?.(),
          ...(await getFbCookies?.()),
          items: products,
        }),
      });
    } catch { }

    return { orderId, customer: data, products };
  };

  const handlePay = async () => {
    setLoadingPay(true);
    const result = await handleRegisterLead();
    if (!result) {
      setLoadingPay(false);
      return;
    }
    const { orderId, customer } = result;

    const params = new URLSearchParams();
    params.set("order", orderId);
    params.set("orderTrackingId", orderId);
    params.set("amount", total.toFixed(2));
    params.set("email", customer.email);
    params.set("phone", customer.phone || "");
    params.set("firstName", customer.firstName);
    params.set("lastName", customer.lastName);
    params.set("address", customer.address);
    params.set("zip", customer.postalCode);
    params.set("city", customer.city);
    params.set("country", (customer.country || "").toUpperCase());
    params.set("locale", locale || "fr");

    if (shopMeta.slug) params.set("shop", shopMeta.slug);
    if (shopMeta.custom_domain) params.set("shopDomain", shopMeta.custom_domain);

    const storedPromo = localStorage.getItem("checkout_promo_code") || promoCode || "";
    if (storedPromo) params.set("promo", storedPromo);

    router.push(`/${safeLocale}/checkout/redirect?` + params.toString());
  };

  // --- Avis clients
  const [reviews, setReviews] = useState<TrustReview[]>([]);
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (!shopId) return;
        const res = await fetch(`/api/shops/${shopId}`, { cache: "no-store" });
        if (!res.ok) return;
        const shop = await res.json();
        const src = shop?.reviews;
        let mapped: TrustReview[] = [];
        if (Array.isArray(src) && src.length) {
          mapped = src.map((r: any, i: number) => ({
            id: r.id ?? `rev-${i}`,
            author: r.author ?? r.name ?? "Client",
            text: r.text ?? r.comment ?? "",
            rating: Number(r.rating ?? 5),
            verified: r.verified ?? true,
            image: r.image ?? r.photoUrl ?? "/images/women-fashion.jpg",
          }));
        } else {
          mapped = [
            {
              id: "r1",
              author: "Catherine.S",
              verified: true,
              rating: 5,
              text: "Authentiques, super bien emballées et livraison rapide. Qualité au rendez-vous, confort top !",
              image: "/avis/boston-suede1.jpeg",
            },
            {
              id: "r2",
              author: "Charlotte.D",
              verified: true,
              rating: 5,
              text: "Je n'arrivais pas à croire le rapport qualité/prix. Service client réactif. Très satisfaite !",
              image: "/avis/boston-suede2.jpeg",
            },
            {
              id: "r3",
              author: "jenny.L",
              verified: true,
              rating: 5,
              text: "Commande sans souci, produit conforme et très confortable. Je recommande les yeux fermés !",
              image: "/avis/boston-suede3.jpeg",
            },
            {
              id: "r4",
              author: "Nadia.S",
              verified: true,
              rating: 4.7,
              text: "Découverte via pub, aucune déception : emballage soigné, qualité impeccable. Merci !",
              image: "/avis/boston-suede4.jpeg",
            },
          ];
        }
        if (mounted) setReviews(mapped);
      } catch (e) {
        console.error("Error fetching reviews", e);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [shopId]);


  return (
    <>

      <div className=" w-full mt-5 flex justify-center">
        <img
          alt="Logo"
          width={167}
          height={24}
          className="object-contain filter"
          src="/logo-freshmode.svg"
        />
      </div>

      <div className=" w-full flex justify-center">
        <TrustSection showTitle={false} reviews={reviews} />
      </div>


      <LuxuryToast
        show={toast.show}
        message={toast.message}
        onClose={() => setToast({ show: false, message: "" })}
      />
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 28 }}
        transition={{ duration: 0.22, ease: [0.36, 0.66, 0.04, 1] }}
        className="w-full max-w-lg mx-auto px-2 sm:px-4 "
      >
        <Form {...form}>
          <form
            className="bg-white/95 shadow-[0_8px_40px_rgba(30,35,60,0.08)] rounded-3xl border border-gray-200 p-5 sm:p-8 flex flex-col gap-7"
            autoComplete="off"
          >
            <div className="mb-1">
              <h2 className="text-xl sm:text-2xl font-black tracking-tight mb-1 text-center text-gray-900 uppercase">
                Livraison & Paiement
              </h2>
              <p className="text-center text-gray-500 text-xs font-light mb-0">
                Vos coordonnées pour la livraison{" "}
                <span className="text-gray-400">(Étape 1/1)</span>
              </p>
            </div>

            {/* ====== CHAMPS RESTAURÉS ====== */}
            <div className="grid md:grid-cols-2 gap-5 sm:border-gray-200">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field, fieldState }) => (
                  <FormItem className="relative">
                    <FormLabel>Prénom</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Votre prénom"
                        autoComplete="given-name"
                        className={`px-5 py-3 bg-[#f7f7fa] rounded-xl border-2 ${fieldState.invalid ? "border-red-400" : "border-gray-200"
                          } text-base`}
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-red-500 mt-1" />
                    {fieldState.isTouched && !fieldState.invalid && field.value.length > 1 && (
                      <CheckCircle2 className="text-green-500 absolute right-2 top-8 h-5 w-5" />
                    )}
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="lastName"
                render={({ field, fieldState }) => (
                  <FormItem className="relative">
                    <FormLabel>Nom</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Votre nom"
                        autoComplete="family-name"
                        className={`px-5 py-3 bg-[#f7f7fa] rounded-xl border-2 ${fieldState.invalid ? "border-red-400" : "border-gray-200"
                          } text-base`}
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-red-500 mt-1" />
                    {fieldState.isTouched && !fieldState.invalid && field.value.length > 1 && (
                      <CheckCircle2 className="text-green-500 absolute right-2 top-8 h-5 w-5" />
                    )}
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field, fieldState }) => (
                  <FormItem className="relative">
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="email"
                        autoComplete="email"
                        className={`px-5 py-3 bg-[#f7f7fa] rounded-xl border-2 ${fieldState.invalid ? "border-red-400" : "border-gray-200"
                          } text-base`}
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-red-500 mt-1" />
                    {fieldState.isTouched && !fieldState.invalid && field.value.includes("@") && (
                      <CheckCircle2 className="text-green-500 absolute right-2 top-8 h-5 w-5" />
                    )}
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel>Téléphone</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        inputMode="tel"
                        autoComplete="tel"
                        className={`px-5 py-3 bg-[#f7f7fa] rounded-xl border-2 ${fieldState.invalid ? "border-red-400" : "border-gray-200"
                          } text-base`}
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-red-500 mt-1" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address"
                render={({ field, fieldState }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Adresse de livraison</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Ex : 12 rue Royale"
                        autoComplete="street-address"
                        className={`px-5 py-3 bg-[#f7f7fa] rounded-xl border-2 ${fieldState.invalid ? "border-red-400" : "border-gray-200"
                          } text-base`}
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-red-500 mt-1" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="postalCode"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel>Code postal</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="75001"
                        autoComplete="postal-code"
                        className={`px-5 py-3 bg-[#f7f7fa] rounded-xl border-2 ${fieldState.invalid ? "border-red-400" : "border-gray-200"
                          } text-base`}
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-red-500 mt-1" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="city"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel>Ville</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Paris"
                        autoComplete="address-level2"
                        className={`px-5 py-3 bg-[#f7f7fa] rounded-xl border-2 ${fieldState.invalid ? "border-red-400" : "border-gray-200"
                          } text-base`}
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-red-500 mt-1" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="country"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel>Pays</FormLabel>
                    <FormControl>
                      <select
                        {...field}
                        autoComplete="country"
                        className={`px-5 py-3 bg-[#f7f7fa] rounded-xl border-2 ${fieldState.invalid ? "border-red-400" : "border-gray-200"
                          } text-base`}
                      >
                        <option value="">Choisir un pays</option>

                        <optgroup label="Europe">
                          <option value="FR">France</option>
                          <option value="BE">Belgique</option>
                          <option value="CH">Suisse</option>
                          <option value="DE">Allemagne</option>
                          <option value="ES">Espagne</option>
                          <option value="IT">Italie</option>
                          <option value="PT">Portugal</option>
                          <option value="NL">Pays-Bas</option>
                          <option value="LU">Luxembourg</option>
                          <option value="IE">Irlande</option>
                          <option value="GB">Royaume-Uni</option>
                          <option value="AT">Autriche</option>
                          <option value="DK">Danemark</option>
                          <option value="SE">Suède</option>
                          <option value="NO">Norvège</option>
                          <option value="FI">Finlande</option>
                          <option value="GR">Grèce</option>
                          <option value="PL">Pologne</option>
                          <option value="HU">Hongrie</option>
                          <option value="CZ">République tchèque</option>
                          <option value="SK">Slovaquie</option>
                          <option value="SI">Slovénie</option>
                          <option value="EE">Estonie</option>
                          <option value="LT">Lituanie</option>
                          <option value="LV">Lettonie</option>
                          <option value="BG">Bulgarie</option>
                          <option value="RO">Roumanie</option>
                          <option value="HR">Croatie</option>
                          <option value="IS">Islande</option>
                          <option value="MT">Malte</option>
                          <option value="CY">Chypre</option>
                        </optgroup>

                        <optgroup label="Amérique du Nord">
                          <option value="US">États-Unis</option>
                          <option value="CA">Canada</option>
                          <option value="MX">Mexique</option>
                        </optgroup>

                        <optgroup label="Amérique du Sud">
                          <option value="BR">Brésil</option>
                          <option value="AR">Argentine</option>
                          <option value="CO">Colombie</option>
                          <option value="CL">Chili</option>
                          <option value="PE">Pérou</option>
                          <option value="EC">Équateur</option>
                          <option value="UY">Uruguay</option>
                          <option value="BO">Bolivie</option>
                          <option value="PY">Paraguay</option>
                        </optgroup>

                        <optgroup label="Afrique">
                          <option value="MA">Maroc</option>
                          <option value="DZ">Algérie</option>
                          <option value="TN">Tunisie</option>
                          <option value="EG">Égypte</option>
                          <option value="SN">Sénégal</option>
                          <option value="CI">Côte d’Ivoire</option>
                          <option value="CM">Cameroun</option>
                          <option value="NG">Nigéria</option>
                          <option value="GH">Ghana</option>
                          <option value="KE">Kenya</option>
                          <option value="ZA">Afrique du Sud</option>
                        </optgroup>

                        <optgroup label="Asie">
                          <option value="CN">Chine</option>
                          <option value="JP">Japon</option>
                          <option value="KR">Corée du Sud</option>
                          <option value="IN">Inde</option>
                          <option value="HK">Hong Kong</option>
                          <option value="SG">Singapour</option>
                          <option value="TH">Thaïlande</option>
                          <option value="MY">Malaisie</option>
                          <option value="PH">Philippines</option>
                          <option value="ID">Indonésie</option>
                          <option value="VN">Vietnam</option>
                          <option value="TR">Turquie</option>
                          <option value="AE">Émirats arabes unis</option>
                          <option value="SA">Arabie saoudite</option>
                          <option value="IL">Israël</option>
                        </optgroup>

                        <optgroup label="Océanie">
                          <option value="AU">Australie</option>
                          <option value="NZ">Nouvelle-Zélande</option>
                        </optgroup>
                      </select>
                    </FormControl>
                    <FormMessage className="text-xs text-red-500 mt-1" />
                  </FormItem>
                )}
              />
            </div>

            <div className="pt-8 mt-2 flex flex-col gap-6 border-t border-gray-200">
              <div className="font-bold text-lg text-gray-900 text-center">
                Total&nbsp;:{" "}
                <span className="tracking-wider">{total.toFixed(2)} €</span>
              </div>

              {discount > 0 && (
                <div className="text-center text-green-600 text-sm">
                  Privilège : –{discount.toFixed(2)} €
                  {promoCode && (
                    <span>
                      {" "}
                      (code : <b>{promoCode}</b>)
                    </span>
                  )}
                </div>
              )}

              {/* <FourInstallments price={total} showInfoLink /> */}

              <div className="flex justify-center">
                <div className="flex items-start gap-2 text-xs sm:text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 max-w-lg shadow-sm text-center mb-3">
                  <ShieldCheck
                    className="mt-1 flex-shrink-0 text-green-600"
                    size={20}
                  />
                  <div className="flex-1">
                    Paiement <b>100% sécurisé</b> — redirection vers
                    {isSolena ? (
                      <> la page de paiement <b>Société Générale – Sogecommerce</b>. </>
                    ) : (
                      <> notre page de paiement partenaire. </>
                    )}
                    <br />
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto justify-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const hostname = typeof window !== "undefined" ? window.location.hostname : "";
                    const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
                    const target = isLocal
                      ? "http://localhost:3001/dashboard/solena/home"
                      : "https://www.solena-paris.com/fr/home";
                    // Hard redirect so it works across domains/environments
                    window.location.href = target;
                  }}
                  className="w-full sm:w-40 h-12 rounded-xl border"
                >
                  Retour
                </Button>

                <Button
                  type="button"
                  onClick={handlePay}
                  disabled={loadingPay || !form.formState.isValid}
                  style={{ whiteSpace: "nowrap" }}
                  className="w-full sm:w-52 bg-gradient-to-r from-green-600 to-green-400 text-white rounded-xl shadow-lg font-semibold h-12 flex items-center justify-center gap-2"
                >
                  {loadingPay ? (
                    <>
                      <Banknote className="animate-spin h-5 w-5" />
                      Paiement sécurisé...
                    </>
                  ) : (
                    <>
                      <Banknote className="h-5 w-5" />
                      Finaliser mon achat
                    </>
                  )}
                </Button>
              </div>

              <PaymentMethods />
            </div>

            <p className="text-xs text-center text-gray-400 pt-3">
              Vos données sont confidentielles, chiffrées et traitées en France
              🇫🇷
            </p>
          </form>
        </Form>
      </motion.div>
      <AvisClientStickyToast />
    </>
  );
}

export default CustomerStep;
