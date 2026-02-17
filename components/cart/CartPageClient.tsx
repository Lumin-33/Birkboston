//components/cart/CartPageClient.tsx
"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Trash2 } from "lucide-react";
import { useCheckout } from "@/components/checkout/checkout-provider";
import { useEffect, useState } from "react";
import { trackViewContent } from "@/lib/facebook";
import { CustomerStep } from "@/components/checkout/customer-step";
import UpsellPromoToast from "@/components/cart/UpsellPromoToast";
import PromoCodeInput from "@/components/cart/PromoCodeInput";
import type { Customer } from "@/types/customer";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import PaymentMethods from "../payment-methods";
import FourInstallments from "../products/FourInstallments";
import LeadMagnetCombo from "../lead/LeadMagnetEmail";
import LuxuryCartLoader from "../ui/LuxuryCartLoader";
import AvisClientStickyToast from "../home/AvisClientStickyToast";

// Helpers
function safeFixed(n: unknown): string {
  return typeof n === "number" && !isNaN(n) ? n.toFixed(2) : "0.00";
}
function MiniBadge({ text }: { text: string }) {
  return (
    <span className="inline-block bg-[#bfa46f]/10 border border-[#bfa46f]/30 text-[#232526] text-[11px] uppercase font-bold tracking-wide px-2 py-1 rounded-md">
      {text}
    </span>
  );
}

function computePairPromo(cart: any[]) {
  if (!cart || cart.length < 2) return { promoIndexes: [], promoTotal: 0, discountByIndex: {} };
  type CartEntry = { index: number; price: number; item: any };
  let expanded: CartEntry[] = [];
  cart.forEach((item, idx) => {
    const price = typeof item.price_flash === "number" && !isNaN(item.price_flash)
      ? item.price_flash
      : typeof item.price === "function"
        ? item.price(1)
        : item.price ?? item.product?.price ?? 0;
    for (let q = 0; q < item.quantity; q++) {
      expanded.push({ index: idx, price: Number(price), item });
    }
  });
  expanded.sort((a, b) => a.price - b.price);
  const discountByIndex: Record<number, number> = {};
  let promoTotal = 0;
  const promoIndexes: number[] = [];
  for (let i = 1; i < expanded.length; i += 2) {
    const first = expanded[i - 1];
    const second = expanded[i];
    const promoTarget = first.price <= second.price ? first : second;
    const discount = Math.round(promoTarget.price * 0.3 * 100) / 100;
    discountByIndex[promoTarget.index] = (discountByIndex[promoTarget.index] || 0) + discount;
    promoIndexes.push(promoTarget.index);
    promoTotal += discount;
  }
  return { promoIndexes, promoTotal, discountByIndex };
}

type CartPageClientProps = { locale: string };

export default function CartPageClient({ locale }: CartPageClientProps) {
  const {
    cart,
    removeFromCart,
    clearCart,
    isCartReady,
    restoreCart,
    setOrderTrackingId
  } = useCheckout();

  const [promoCode, setPromoCode] = useState<string | null>(null);
  const [promoData, setPromoData] = useState<any>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [showUpsell, setShowUpsell] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [firstLoad, setFirstLoad] = useState(true);

  useEffect(() => {
  // Si l’URL contient ?promo=, alors auto-remplir le champ promo, sinon ne rien faire
  const urlPromo =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("promo")
      : null;
  if (urlPromo && !promoCode) {
    setPromoCode(urlPromo);
    handleApplyPromo(urlPromo);
    // Optionnel : on peut forcer l’enregistrement en localStorage
    if (typeof window !== "undefined") {
      localStorage.setItem("checkout_promo_code", urlPromo);
    }
  }
  // Sinon ne restore PAS automatiquement un ancien code promo du storage
  // On laisse le champ vierge
}, []);

  useEffect(() => {
    if (isCartReady) setFirstLoad(false);
  }, [isCartReady]);

  const { promoIndexes, promoTotal, discountByIndex } = computePairPromo(cart);

  const originalTotal = cart.reduce((sum: number, item: any) => {
    const price = typeof item.price_flash === "number" && !isNaN(item.price_flash)
      ? item.price_flash
      : typeof item.price === "function"
        ? item.price(1)
        : item.price ?? item.product?.price ?? 0;
    return sum + Number(price) * item.quantity;
  }, 0);

  // -- CALCUL DU TOTAL FINAL --
  const autoPromo = promoTotal > 0 ? promoTotal : 0;
  let codePromoValue = 0;
  let displayTotal = originalTotal - autoPromo;

  const effectivePromo = promoData && promoData.valid !== false;
  if (effectivePromo) {
    if (promoData.discount_type === "percent") {
      codePromoValue = Math.round(displayTotal * (promoData.value / 100) * 100) / 100;
    } else if (promoData.discount_type === "amount") {
      codePromoValue = Math.min(displayTotal, promoData.value);
    }
    displayTotal = Math.max(0, displayTotal - codePromoValue);
  }

  // PATCH: Accept restoreData param pour éviter revalidation lors du restore
  async function handleApplyPromo(
    code: string,
    isRestore = false,
    restoreData?: any
  ) {
    setPromoLoading(true);
    setPromoError(null);
    setPromoCode(null);
    setPromoData(null);
    try {
      if (isRestore && restoreData) {
        setPromoCode(code);
        setPromoData(restoreData);
        setPromoError(null);
        return;
      }
      const cartTotal = originalTotal - promoTotal;
      const res = await fetch("/api/promo/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, cartTotal }),
      });
      const json = await res.json();
      if (!json.valid) throw new Error(json.error || "Code invalide");
      setPromoCode(code);
      setPromoData(json.promo);
      setPromoError(null);
      // Sauvegarde la promo dans le localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem("checkout_promo_code", code);
        localStorage.setItem("checkout_promo_data", JSON.stringify(json.promo));
      }
    } catch (e: any) {
      setPromoError(e.message);
      setPromoCode(null);
      setPromoData(null);
      if (typeof window !== "undefined") {
        localStorage.removeItem("checkout_promo_code");
        localStorage.removeItem("checkout_promo_data");
      }
    } finally {
      setPromoLoading(false);
    }
  }

  // Clean le localStorage promo si clearCart
  const handleClearCart = () => {
    clearCart();
    if (typeof window !== "undefined") {
      localStorage.removeItem("checkout_promo_code");
      localStorage.removeItem("checkout_promo_data");
    }
    setPromoCode(null);
    setPromoData(null);
  };

  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams.get("order");

  useEffect(() => {
    document.body.classList.add("bg-carbon-luxe");
    return () => {
      document.body.classList.remove("bg-carbon-luxe");
    };
  }, []);

  useEffect(() => {
    if (!isCartReady || !cart.length) return;
    const contentId = cart.length > 0 ? String(cart[0].product_id || cart[0].id) : "";
    const cartTotal = cart.reduce((sum: number, item: any) => {
      let price = typeof item.price === "function"
        ? Number(item.price(1))
        : typeof item.price === "string"
          ? parseFloat(item.price)
          : Number(item.price ?? 0);
      return sum + price * (item.quantity ?? 1);
    }, 0);
    trackViewContent({
      id: contentId,
      name: "Cart Page",
      price: cartTotal,
      category: "cart",
    });
  }, [cart, isCartReady]);

useEffect(() => {
  if (!orderId) return;
  setRestoreLoading(true);
  handleClearCart();
  fetch(`/api/restore-cart?order=${encodeURIComponent(orderId)}`)
    .then(res => res.json())
    .then((apiData) => {
      setRestoreLoading(false);
      const { products, error, promo_code, discount } = apiData;
      if (error) {
        setRestoreError("Panier introuvable ou expiré.");
      } else if (Array.isArray(products) && products.length > 0) {
        const mapped = products.map((item: any) => ({
          product_id: item.product_id || item.id || "",
          quantity: item.quantity,
          color: item.color,
          size: item.size,
          price: typeof item.price === "number" ? item.price : Number(item.price) || 0,
          name: item.name,
          image: item.image,
          sub_category: item.sub_category || item.product?.sub_category || "",
        }));
        restoreCart(mapped);
        setRestoreError(null);
        // ---------- PATCH PROMO ----------
        if (promo_code && discount > 0) {
          // Injection directe de la promo du back (option 2)
          handleApplyPromo(
            promo_code,
            true,
            { value: discount, discount_type: "amount", valid: true }
          );
        }
        // -----------------------------------
      } else {
        setRestoreError("Panier vide ou expiré.");
      }
    })
    .catch(() => {
      setRestoreLoading(false);
      if (
        typeof window !== "undefined" &&
        (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
      ) {
        setRestoreError(
          "Restauration du panier non disponible en local. Vérifie la connexion à ta base Supabase et tes variables d'environnement."
        );
      } else {
        setRestoreError("Erreur lors de la restauration du panier.");
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [orderId]);



  useEffect(() => {
    const dismissedAt = parseInt(localStorage.getItem("dismissedUpsell") || "0", 10);
    const now = Date.now();
    const expired = now - dismissedAt > 24 * 60 * 60 * 1000;
    if (cart.length === 1 && (isNaN(dismissedAt) || expired)) {
      setShowUpsell(true);
    } else {
      setShowUpsell(false);
    }
  }, [cart]);

  // checkout
  const handleGoToCheckout = () => {
    const newOrderId = `ORDER-${Date.now()}`;
    setOrderTrackingId(newOrderId);
    const totalDiscount = (promoTotal || 0) + (codePromoValue || 0);

    if (typeof window !== "undefined") {
      localStorage.setItem("order_tracking_id", newOrderId);
      localStorage.setItem("checkout_total", displayTotal.toString());
      localStorage.setItem("checkout_discount", totalDiscount.toString());
      if (promoCode) localStorage.setItem("checkout_promo_code", promoCode);
      if (promoData) localStorage.setItem("checkout_promo_data", JSON.stringify(promoData));
    }
    const products = encodeURIComponent(JSON.stringify(
      cart.map(item => ({
        ...item,
        product_id: item.product_id || item.id || "",
      }))
    ));
    const email = customer?.email || "";
    const firstName = customer?.firstName || "";
    const lastName = customer?.lastName || "";
    const address = customer?.address || "";
    const zip = customer?.postalCode || "";
    const city = customer?.city || "";
    const country = customer?.country || "";
    router.push(
      `/${locale}/checkout?order=${newOrderId}&amount=${displayTotal}` +
      `&email=${encodeURIComponent(email)}` +
      `&firstName=${encodeURIComponent(firstName)}` +
      `&lastName=${encodeURIComponent(lastName)}` +
      `&address=${encodeURIComponent(address)}` +
      `&zip=${encodeURIComponent(zip)}` +
      `&city=${encodeURIComponent(city)}` +
      `&country=${encodeURIComponent(country)}` +
      `&orderTrackingId=${newOrderId}` +
      `&products=${products}` +
      (promoCode ? `&promo=${promoCode}` : "")
    );
  };

  // ETATS
  if (restoreLoading) return <LuxuryCartLoader />;
  if (restoreError) return (
    <div className="text-center py-24 max-w-3xl mx-auto">
      <h1 className="text-2xl font-serif font-bold mb-4 text-[#d4b483]">Erreur</h1>
      <p className="mb-6 text-[#bfa46f]">{restoreError}</p>
      <Link href={`/${locale}/products`}>
        <Button>Voir nos produits</Button>
      </Link>
    </div>
  );
  if (!isCartReady || (firstLoad && cart.length === 0)) return <LuxuryCartLoader />;
  if (isCartReady && cart.length === 0) return (
    <div className="flex flex-col items-center justify-center w-full min-h-[calc(100vh-110px)] bg-luxury-gold px-0 py-10 transition-all sm:px-0">
      <div className="w-full min-h-[65vh] flex flex-col items-center justify-center bg-white/85 backdrop-blur-2xl px-4 py-16 sm:max-w-lg sm:mx-auto sm:rounded-3xl sm:shadow-2xl sm:border sm:border-[#bfa46f]/15 sm:backdrop-blur-lg sm:px-8 glass-card">
        <ShieldCheck className="w-14 h-14 text-[#ffe6a4] mb-4 drop-shadow-lg" />
        <h1 className="text-3xl font-extrabold mb-4 tracking-tight font-serif bg-clip-text text-transparent bg-gradient-to-r from-[#d4b483] via-[#fff7e1] to-[#bfa46f] drop-shadow">
          Votre panier est vide
        </h1>
        <p className="mb-8 text-[#bfa46f] text-lg font-medium text-center">
          Ajoutez vos coups de cœur pour profiter du luxe accessible.
        </p>
        <Link href={`/${locale}/products`}>
          <Button className="bg-gradient-to-r from-[#d8b86a] via-[#ffe6a4] to-[#bfa46f] text-black font-bold px-7 py-3 rounded-xl shadow-xl border-none text-lg hover:brightness-110 transition w-full sm:w-auto">
            Retour à la boutique
          </Button>
        </Link>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className="max-w-4xl mx-auto px-4 py-24">
      <h1 className="text-2xl font-semibold mb-6 text-[#232526]">Saisissez votre adresse de livraison</h1>
      <CustomerStep
        customer={customer}
        setCustomer={setCustomer}
        total={displayTotal}
        nextStep={() => setStep(3)}
        previousStep={() => setStep(1)} locale={locale}      />
    </div>
  );
  // console.log({ displayTotal, promoCode, promoData, promoTotal, codePromoValue, originalTotal });

  // PANIER PRODUITS + RÉCAP
  return (
    <div className="w-full bg-luxury-gold flex flex-col gap-8 pt-8 pb-24 sm:pb-14 min-h-[100dvh]">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-col xl:flex-row gap-8 xl:gap-12 w-full max-w-screen-xl mx-auto px-1 sm:px-4 py-0 mt-40 sm:mt-60"
        style={{ overflowX: "visible", minHeight: "75vh" }}
      >
        {/* PANIER PRODUITS */}
        <div className="flex-1 bg-white/90 backdrop-blur-xl border border-[#bfa46f]/20 rounded-3xl shadow-xl px-2 py-6 sm:px-6 min-w-0 glass-card transition-all duration-300">
          <h1 className="text-2xl md:text-3xl font-extrabold mb-6 tracking-tight font-serif bg-clip-text text-transparent bg-gradient-to-r from-[#d4b483] via-[#fff7e1] to-[#bfa46f] drop-shadow">
            Votre panier
          </h1>
          <div className="space-y-2">
            {cart.map((item: any, index: number) => {
              const hasFlash = typeof item.price_flash === "number" && !isNaN(item.price_flash);
              const raw = hasFlash
                ? item.price_flash
                : typeof item.price === "function"
                  ? item.price(1)
                  : item.price ?? item.product?.price ?? 0;
              const price = Number(raw);
              const promo = discountByIndex[index] ?? 0;
              const hasPromo = promo > 0;
              const sub_category = item.sub_category || item.product?.sub_category || "";
              return (
                <motion.div
                  key={`${item.id}-${item.color ?? ""}-${item.size ?? ""}-${index}`}
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.13, delay: index * 0.05 }}
                  className="flex flex-row items-center justify-between gap-2 sm:gap-5 py-3 border-b border-[#eee8d1]/60 last:border-none"
                >
                  <Link
                    href={`/products/${item.product?.slug ?? item.product?.id ?? item.id}`}
                    className="flex items-center gap-2 sm:gap-5 group min-w-0"
                  >
                    <div className="w-16 h-16 sm:w-20 sm:h-20 relative rounded-xl overflow-hidden shadow bg-gradient-to-tr from-gray-100 via-white to-gray-200 flex-shrink-0">
                      {item.image ? (
                        <Image src={item.image} alt={item.name} fill className="object-cover transition-transform duration-300 group-hover:scale-105" />
                      ) : (
                        <div className="w-full h-full bg-gray-100" />
                      )}
                      {hasFlash && (
                        <MiniBadge text="Vente Flash" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h2 className="font-bold text-base sm:text-lg text-[#232526] truncate font-sans">{item.name}</h2>
                      <div className="flex flex-wrap items-center gap-1 text-[12px] text-[#bfa46f] font-medium">
                        {item.color && <span>Couleur : {item.color}</span>}
                        {item.size && <span>{(sub_category?.toLowerCase() === "Shoes" ? "Taille" : sub_category?.toLowerCase() === "bag" ? "Dimensions" : "Taille")} : {item.size}</span>}
                        <span>{item.quantity} × {safeFixed(price)} €</span>
                      </div>
                      {/* Prix barré si flash */}
                      {hasFlash && (
                        <span className="block text-xs mt-0.5 text-gray-400">
                          <s>Prix normal : {safeFixed(item.price)} €</s>
                        </span>
                      )}
                      {hasPromo && (
                        <span className="inline-block mt-1 px-2 py-0.5 bg-green-50 text-green-700 rounded-xl text-xs font-semibold">
                          -{safeFixed(promo)} € sur ce produit
                        </span>
                      )}
                    </div>
                  </Link>
                  <div className="flex flex-col items-end gap-1">
                    <span className={`flex items-baseline gap-1 text-base sm:text-lg font-bold ${hasPromo ? "text-green-700" : "text-[#232526]"}`}>
                      <span>
                        {hasPromo
                          ? ((price * item.quantity) - promo).toFixed(2)
                          : safeFixed(price * item.quantity)}
                      </span>
                      <span className="text-sm sm:text-base font-semibold text-gray-500 whitespace-nowrap">€</span>
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="rounded-full border border-gray-200 hover:border-red-400 transition"
                      onClick={() => removeFromCart(item.id, item.color, item.size)}
                    >
                      <Trash2 className="w-5 h-5 text-gray-400 hover:text-red-400" />
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
        {/* RÉCAPITULATIF & PAIEMENT */}
        <div
          className={`
            w-full xl:w-[370px]
            bg-white/95 backdrop-blur-2xl border border-[#bfa46f]/25
            shadow-[0_4px_32px_0_rgba(30,30,30,0.13)]
            rounded-3xl px-3 py-7
            min-w-0 transition-all duration-300 font-sans
            mt-6 xl:mt-0
            ${typeof window !== "undefined" && window.innerWidth >= 1280 ? "sticky top-8 self-start" : ""}
          `}
        >
          <h3 className="text-xl font-extrabold mb-3 font-serif text-[#232526]">
            Récapitulatif
          </h3>
          <PromoCodeInput
            applyPromo={handleApplyPromo}
            isLoading={promoLoading}
            error={promoError ?? undefined}
            appliedCode={promoCode}
          />
          <div className="flex flex-col gap-2 my-3">
            <div className="flex justify-between text-base text-[#232526]">
              <span>Sous-total</span>
              <span className="font-medium">{safeFixed(originalTotal)} €</span>
            </div>
            {promoTotal > 0 && (
              <div className="flex justify-between text-[16px] font-bold text-[#bfa46f]">
                <span>Remise -30%</span>
                <span className="font-bold">– {promoTotal.toFixed(2)} €</span>
              </div>
            )}
            {promoData && (
              <div className="flex justify-between text-[15px] text-blue-700 font-bold">
                <span>
                  {promoData.description || `Code ${promoCode}`}
                </span>
                <span>
                  – {codePromoValue.toFixed(2)} €
                </span>
              </div>
            )}
            <div className="flex justify-between text-lg font-extrabold mt-2 pt-2 border-t border-[#eee8d1] text-[#232526]">
              <span>Total</span>
              <span className="tracking-wider transition-all duration-200">
                {promoLoading
                  ? <span className="inline-block animate-pulse w-24 h-7 bg-[#fefbf3] rounded-xl">&nbsp;</span>
                  : `${safeFixed(displayTotal)} €`}
              </span>
            </div>
            <div className="my-2">
              {promoLoading ? (
                <div className="animate-pulse h-8 w-full rounded bg-[#fefbf3]" />
              ) : (
                <FourInstallments price={displayTotal} showInfoLink />
              )}
            </div>
          </div>
          <LeadMagnetCombo className="mb-6" />
          <Button
            variant="outline"
            className="rounded-xl w-full py-3 border mt-2"
            onClick={handleClearCart}
          >
            Vider le panier
          </Button>

          <motion.button
            whileHover={{ scale: 1.04, backgroundColor: "#232526" }}
            whileTap={{ scale: 0.98 }}
            className="rounded-xl w-full py-3 text-base mt-3 bg-gradient-to-r from-black via-gray-900 to-gray-800 text-white font-bold tracking-wide shadow-xl uppercase transition-all duration-200 border border-gray-900/10 hover:from-[#252627] hover:to-[#2c3e50] hover:shadow-2xl"
            onClick={handleGoToCheckout}
          >
            Régler votre commande
          </motion.button>
          <div className="flex flex-wrap gap-3 justify-center items-center mt-5 mb-2 border-t border-gray-100 pt-4">
            <span className="text-xs text-[#bfa46f] mr-3">Paiement sécurisé </span>
            <PaymentMethods />
          </div>
          <div className="w-full flex flex-col items-center mt-6">
            <div className="mb-1 text-center font-semibold text-base text-[#232526]">Revendeur agréé</div>
            <div className="bg-white border border-gray-200 rounded-lg shadow px-4 py-2 flex flex-col items-center hover:shadow-[0_2px_12px_rgba(0,182,122,0.12)] transition" style={{ maxWidth: 240 }}>
              <div className="flex items-center gap-2">
                <svg width="22" height="22" viewBox="0 0 40 40" className="inline-block mr-2"><g><polygon fill="#00B67A" points="20 32.582 31.798 40 28.694 25.276 40 15.277 24.97 13.986 20 0 15.03 13.986 0 15.277 11.306 25.276 8.202 40"></polygon><polygon fill="#005128" points="20 32.582 31.798 40 28.694 25.276"></polygon></g></svg>
                <span className="text-[#00B67A] font-bold">Trustpilot</span>
                <span className="text-xs text-[#bfa46f] ml-2">Basé sur 4 385 avis</span>
              </div>
              <div className="flex mt-1 gap-0.5">
                {[...Array(4)].map((_, i) => (
                  <svg key={i} width="20" height="20" viewBox="0 0 24 24" fill="#00B67A"><path d="M12 .587l3.668 7.431 8.332 1.151-6.064 5.948 1.543 8.211L12 18.897l-7.479 4.431 1.543-8.211L0 9.169l8.332-1.151z"></path></svg>
                ))}
                <svg width="20" height="20" viewBox="0 0 24 24">
                  <defs>
                    <linearGradient id="half-grad">
                      <stop offset="50%" stopColor="#00B67A"/>
                      <stop offset="50%" stopColor="#e5e7eb"/>
                    </linearGradient>
                  </defs>
                  <path
                    d="M12 .587l3.668 7.431 8.332 1.151-6.064 5.948 1.543 8.211L12 18.897l-7.479 4.431 1.543-8.211L0 9.169l8.332-1.151z"
                    fill="url(#half-grad)"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
      <UpsellPromoToast
        open={showUpsell}
        onClose={() => {
          localStorage.setItem("dismissedUpsell", Date.now().toString());
          setShowUpsell(false);
        }}
        
      />
    <AvisClientStickyToast /> 
    </div>
  );
}
