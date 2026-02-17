// components/products/product-details-page.tsx
"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { getTestCode, getFbp, getFbc } from "@/lib/facebook";
import { v4 as uuidv4 } from "uuid";
import { useTracking } from "@/lib/tracking/tracking-provider";
import { ProductInfo } from "@/components/products/product-info";
import { sanitizeImageUrl, cn } from "@/lib/utils";
import ImageCarousel from "./ImageCarousel";
import { BestSellersCarousel } from "@/components/home/BestSellersCarousel";
import FAQ from "@/components/FAQ";
import FAQ2 from "@/components/FAQ2";
import { getBestSellers } from "@/lib/products";
import type { Product } from "@/types/product";
import TrustpilotBadge from "../TrustpilotBadge";
import { FlashSaleTimer } from "@/components/products/FlashSaleTimer";
import FourInstallments from "@/components/products/FourInstallments";
import { motion } from "framer-motion";
import AvisClientSlider from "../home/AvisClientSlider";
import { CheckCircle, Star, Lock, Truck, RefreshCw } from "lucide-react";
import AvisClientStickyToast from "../home/AvisClientStickyToast";

const CartHintBubble = dynamic(() => import("@/components/cart/CartHintBubble"), { ssr: false });

interface ProductDetailsPageProps {
  product: any;
  locale: string;
}

function parseSizes(sizes: unknown): string[] {
  if (Array.isArray(sizes)) return sizes.map(String);
  if (typeof sizes === "string") {
    try {
      const arr = JSON.parse(sizes);
      if (Array.isArray(arr)) return arr.map(String);
    } catch {
      return sizes.split(",").map(s => s.trim()).filter(Boolean);
    }
  }
  return [];
}

export default function ProductDetailsPage({ product, locale }: ProductDetailsPageProps) {
  const { trackEvent } = useTracking();
  const [showHint, setShowHint] = useState(false);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  // Charger les best sellers côté client pour éviter le top-level await
  useEffect(() => {
    setIsMounted(true);
    let mounted = true;
    getBestSellers()
      .then((bs) => {
        if (mounted) setBestSellers(bs || []);
      })
      .catch(() => {
        if (mounted) setBestSellers([]);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // 👉 TRACKING VIEWCONTENT CI-DESSOUS 👇
  useEffect(() => {
    if (!product?.id) return;
    const eventId = uuidv4();

    if (typeof window !== "undefined" && typeof window.fbq === "function") {
      window.fbq("track", "ViewContent", {
        content_ids: [product.id],
        content_name: product.name,
        content_type: "product",
        value: product.price,
        currency: "EUR",
        event_id: eventId,
      });
    }

    fetch("/api/fb-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventName: "ViewContent",
        event_id: eventId,
        value: product.price,
        currency: "EUR",
        content_name: product.name,
        content_category: product.category_slug || product.category,
        content_ids: [product.id],
        content_type: "product",
        fbp: getFbp(),
        fbc: getFbc(),
        test_event_code: getTestCode(),
      }),
    });
  }, [product]);

  // SCROLL SMOOTH VERS FICHE PRODUIT (id=product-section)
  useEffect(() => {
    const handleClick = (e: any) => {
      const href = e.target?.getAttribute("href");
      if (href && href.startsWith("#product-section")) {
        e.preventDefault();
        const target = document.querySelector(href);
        if (target) {
          const offset = 64; // Adapter à ton header sticky
          const y = target.getBoundingClientRect().top + window.scrollY - offset;
          window.scrollTo({ top: y, behavior: "smooth" });
        }
      }
    };
    document.querySelectorAll('a[href^="#product-section"]').forEach(el => {
      el.addEventListener("click", handleClick);
    });
    return () => {
      document.querySelectorAll('a[href^="#product-section"]').forEach(el => {
        el.removeEventListener("click", handleClick);
      });
    };
  }, []);

  const handleAddToCartTracking = () => {
    trackEvent("product_added_to_cart", {
      productId: product.id,
      name: product.name,
    });
    setShowHint(true);
    setTimeout(() => setShowHint(false), 4000);
  };

  const sanitizedHero = sanitizeImageUrl(product.image_url);

  // Parsing robuste des images
  const parseImages = (imgs: any): string[] => {
    if (Array.isArray(imgs)) return imgs;
    if (typeof imgs === "string") {
      try {
        const parsed = JSON.parse(imgs);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return imgs.split(",").map(i => i.trim()).filter(Boolean);
      }
    }
    return [];
  };

  const rawImages = parseImages(product.images);
  let images = rawImages.map((img: any) => sanitizeImageUrl(typeof img === 'string' ? img : (img?.url || img?.image_url || "")));
  images = images.filter((img) => img && img !== sanitizedHero && img !== "/placeholder.png");
  images.unshift(sanitizedHero);

  let displayedSizes: string[] = [];
  const parsedSizes = parseSizes(product.sizes);
  if (parsedSizes.length > 0) {
    displayedSizes = parsedSizes;
  } else if (typeof product.category_slug === "string") {
    const slug = product.category_slug.toLowerCase();
    if (slug.includes("femme")) {
      displayedSizes = Array.from({ length: 9 }, (_, i) => String(34 + i));
    } else if (slug.includes("homme")) {
      displayedSizes = Array.from({ length: 9 }, (_, i) => String(39 + i));
    } else {
      displayedSizes = [35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45].map(String);
    }
  } else {
    displayedSizes = [35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45].map(String);
  }

  const now = new Date();
  const flashValid =
    product.price_flash &&
    product.flash_ends_at &&
    new Date(product.flash_ends_at) > now;
  const realPrice = flashValid ? product.price_flash : product.price;

  return (
    <>
      {/* SECTION PRODUIT */}
      <section className="w-full max-w-[1600px] mx-auto px-0 sm:px-6 mt-14 sm:mt-24">
        {showHint && <CartHintBubble />}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-start">
          {/* CAROUSEL HERO */}
          <div className="zippy flex flex-col items-center gap-6">
            <div className="block w-full mt-6 sm:mt-10">
              <ImageCarousel images={images} />
            </div>
          </div>
          {/* FICHE PRODUIT */}
          <div id="product-section" className="spacedZippy w-full max-w-lg mx-auto">
            {product.price_flash && product.flash_ends_at && (
              <FlashSaleTimer endsAt={product.flash_ends_at} />
            )}
            {isMounted && (
              <ProductInfo
                product={{
                  ...product,
                  image_url: sanitizedHero,
                  images: images,
                  sizes: displayedSizes,
                }}
                locale={locale}
                onAddToCart={handleAddToCartTracking}
                bottomSlot={<FourInstallments price={realPrice} showInfoLink />}
              />
            )}
            {!isMounted && (
              <div className="h-96 w-full animate-pulse bg-gray-100 rounded-lg" />
            )}
          </div>
        </div>
      </section>

      {/* SOCIAL PROOF : AVIS SLIDER + CTA */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 1, delay: 0.22, ease: "backOut" }}
        className="w-full flex flex-col items-center my-10"
      >
        <div className="w-full flex justify-center">
          <AvisClientSlider
            cta={(
              <motion.a
                href="#product-section"
                whileHover={{ scale: 1.06 }}
                className="mt-5 inline-block px-6 py-2 rounded-full bg-gradient-to-r from-[#c7a86a] via-[#f7e7c1] to-[#96824a] text-[#232526] font-bold text-md shadow-lg uppercase tracking-wide"
              >
                Je veux mon sac maintenant
              </motion.a>
            )}
          />
        </div>
      </motion.section>

      {/* TRUSTPILOT + BADGE LÉGAL + CHECKLIST REASSURANCE */}
      <section className="max-w-[740px] mx-auto flex flex-col items-center justify-center py-6 mb-1">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.18, duration: 0.5 }}
          className="w-full flex flex-col items-center"
        >
          <div className="text-lg font-bold text-center mb-2 text-[#bfa46f]">
            Revendeur agréé
          </div>
          <TrustpilotBadge reviews={[]} />
          <ul className="mt-5 space-y-3 text-[#232526] w-full max-w-md text-[15px] mx-auto">
            <li className="flex items-center gap-3">
              <Star className="w-5 h-5 text-[#c7a86a] fill-[#c7a86a]" />
              <span>+4 500 avis vérifiés 5★</span>
            </li>
            <li className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-[#bfa46f]" />
              <span>Livraison gratuite & suivie</span>
            </li>
            <li className="flex items-center gap-3">
              <Lock className="w-5 h-5 text-[#a68d49]" />
              <span>Paiement 100% sécurisé (CB, 4x sans frais)</span>
            </li>
            <li className="flex items-center gap-3">
              <RefreshCw className="w-5 h-5 text-[#bfa46f]" />
              <span>Satisfait ou remboursé 14j</span>
            </li>
            <li className="flex items-center gap-3">
              <Truck className="w-5 h-5 text-[#bfa46f]" />
              <span>Expédié depuis la France 🇫🇷</span>
            </li>
          </ul>
        </motion.div>
      </section>

      {/* FAQ = RASSURANCE, SOULEVE LES FREINS */}
      <section className="max-w-[900px] mx-auto p-2 sm:p-4">
        <FAQ />
      </section>

      {/* BEST SELLERS */}
      <section className="w-screen max-w-none px-0 py-10 sm:py-12 bg-white/0 relative overflow-x-visible">
        <h3 className="text-2xl md:text-3xl font-bold mb-8 text-center">
          Notre sélection pour vous...
        </h3>
        <BestSellersCarousel products={bestSellers} locale={locale} />
      </section>

      {/* STICKY BAR MOBILE (optional - désactive si trop) */}
      {/* 
      <div className="fixed bottom-2 left-0 w-full z-50 flex justify-center sm:hidden pointer-events-none">
        <div className="pointer-events-auto px-5 py-3 rounded-full shadow-xl bg-gradient-to-r from-[#fff8de] via-[#c7a86a]/90 to-[#bfa46f] text-[#232526] font-bold text-[16px]">
          Paiement sécurisé · Retour 14j · Expédition rapide
        </div>
      </div>
      */}

      {isMounted && <AvisClientStickyToast />}
    </>
  );
}
