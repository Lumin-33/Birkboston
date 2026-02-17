"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ColorSelector } from "@/components/ui/color-selector";
import { SizeSelector } from "@/components/ui/size-selector";
import QuantitySelector from "@/components/ui/quantity-selector";
import { ShoppingCart, Truck, ShieldCheck, Smile, Users, AlertTriangle } from "lucide-react";
import { Product, formatPrice } from "@/lib/products";
import { useToast } from "@/hooks/use-toast";
import { useCart } from "@/hooks/use-cart";
import AddToCartModal from "@/components/cart/AddToCartModal";
import { trackAddToCart, getTestCode, getFbp, getFbc } from "@/lib/facebook";
import { WhyThisPriceInfo } from "@/components/ui/WhyThisPriceInfo";
import { sendTikTokEvent } from "@/lib/tiktok";
import { v4 as uuidv4 } from "uuid";
import type { CartLine } from "@/components/cart/CartDrawer";

interface ProductInfoProps {
  product: Product;
  locale: string;
  className?: string;
  onAddToCart?: () => void;
  bottomSlot?: React.ReactNode;
  activeColor?: string;
  onColorChange?: (color: string) => void;
}

export function ProductInfo({
  product,
  className,
  locale,
  onAddToCart,
  bottomSlot,
  activeColor,
  onColorChange,
}: ProductInfoProps) {
  const router = useRouter();
  const { toast } = useToast();
  const { addItem } = useCart();

  const availableColors = product.colors || [];
  const availableSizes = product.sizes || [];

  const getInitialColor = () => {
    if (availableColors.length === 0) return "";
    const first = availableColors[0];
    return typeof first === "string" ? first : first.name;
  };

  const [selectedSize, setSelectedSize] = useState<string>(availableSizes[0] || "");
  const [quantity, setQuantity] = useState<number>(1);
  const [modalOpen, setModalOpen] = useState(false);

  // Sync internal state with external activeColor
  const [color, setColor] = useState<string>(activeColor || getInitialColor());

  useEffect(() => {
    if (activeColor) {
      setColor(activeColor);
    }
  }, [activeColor]);

  const handleColorChange = (newColor: string) => {
    setColor(newColor);
    if (onColorChange) onColorChange(newColor);
  };

  // Social proof simulation
  const [viewers, setViewers] = useState(0);
  useEffect(() => {
    setViewers(Math.floor(Math.random() * 5) + 8); // Entre 8 et 12
    const interval = setInterval(() => {
      setViewers(Math.floor(Math.random() * 5) + 8);
    }, 12000 + Math.random() * 8000);
    return () => clearInterval(interval);
  }, []);

  const isBag = product.sub_category?.toLowerCase() === "bag";
  const isFlash =
    typeof product.price_flash === "number" &&
    !isNaN(product.price_flash) &&
    product.price_flash > 0 &&
    product.price_flash < product.price;

  const displayPrice = isFlash ? product.price_flash : product.price;

  const handleAddToCart = async () => {
    if (!product.id) return;
    const priceToTrack =
      typeof displayPrice === "number" ? displayPrice : product.price ?? 0;

    // ✅ Ligne conforme au store (utilisée pour la clé de merge & l'affichage)
    const line: CartLine = {
      // lineId sera ajouté par le store
      productId: product.id,
      slug: product.slug ?? "",
      title: product.name,
      price: priceToTrack,
      quantity,
      image: product.image_url ?? product.images?.[0] ?? "/placeholder.png",
      size: selectedSize || "",

      color: color || "",
      variantId: undefined,
      bundleId: undefined,
    } as any;

    // ✅ Objet "legacy" attendu en 1er argument
    const legacyProduct = {
      id: product.id,
      name: product.name,
      price: priceToTrack,
      old_price: product.old_price,
      image_url: product.image_url ?? product.images?.[0] ?? "",
      stock: product.stock ?? 0,
      colors: product.colors ?? [],
      sizes: product.sizes ?? [],
      description: product.description ?? "",
      offer: undefined,
      images: product.images ?? [],
      shop_id: product.shop_id ?? "",
      slug: product.slug ?? "",
      category: product.category_slug ?? product.category ?? "",
      category_slug: product.category_slug ?? "",
      sub_category: product.sub_category ?? "",
      brand: product.brand ?? undefined,
      price_flash: product.price_flash,
      flash_ends_at: product.flash_ends_at,
      is_best_seller: product.is_best_seller,
    };

    // 🔧 Signature: addItem(legacyProduct, quantity, color, selectedSize, line)
    addItem(legacyProduct, quantity, color, selectedSize, line);

    const eventId = uuidv4();

    if (typeof window !== "undefined" && typeof window.fbq === "function") {
      window.fbq("track", "AddToCart", {
        content_name: product.name,
        content_category: product.category_slug || product.category,
        value: priceToTrack,
        currency: "EUR",
        content_ids: [product.id],
        content_type: "product",
        num_items: quantity,
        event_id: eventId,
      });
    }

    try {
      await fetch("/api/fb-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventName: "AddToCart",
          event_id: eventId,
          value: priceToTrack,
          currency: "EUR",
          content_name: product.name,
          content_category: product.category_slug || product.category,
          content_ids: [product.id],
          content_type: "product",
          num_items: quantity,
          test_event_code: getTestCode(),
          fbp: getFbp(),
          fbc: getFbc(),
        }),
      });
    } catch (err) {
      console.error("FB CAPI AddToCart error", err);
    }

    sendTikTokEvent({
      event: "AddToCart",
      url: window.location.href,
      properties: {
        content_id: product.slug,
        content_name: product.name,
        content_type: "product",
        value: priceToTrack,
        currency: "EUR",
      },
      user: {
        user_agent: navigator.userAgent,
      },
    });

    if (typeof window !== "undefined" && typeof window.ttq === "object") {
      window.ttq.track("AddToCart", {
        content_id: product.slug,
        content_name: product.name,
        content_type: "product",
        value: priceToTrack,
        currency: "EUR",
      });
    }

    setModalOpen(true);

    toast({
      title: "Ajouté au panier",
      description: `${quantity} × ${product.name} ${color ? `(${color})` : ""}${selectedSize ? ` [${selectedSize}]` : ""}`,
    });

    trackAddToCart({
      id: product.id,
      name: product.name,
      price: priceToTrack,
      quantity,
      category: product.category_slug || product.category,
    });

    if (onAddToCart) onAddToCart();
  };

  const handleCloseModal = () => setModalOpen(false);

  // -------- SCARCITY & PANIC MESSAGE --------
  const isLowStock = typeof product.stock === "number" && product.stock <= 5 && product.stock > 0;
  const isUltraPanic = typeof product.stock === "number" && product.stock <= 2 && product.stock > 0;

  return (
    <div className={`space-y-2 mx-auto ${className || ""}`}>
      {/* OFFER */}
      {product.offer?.active && (
        <div className="inline-block px-3 py-1.5 border border-gray-200 text-xs font-medium tracking-wider uppercase">
          {product.offer.text}
        </div>
      )}

      <div className="space-y-2">
        <div className="inline-block border-2 border-black text-black mb-2 px-2">
          OFFRE : -30% SUR LE DEUXIÈME ARTICLE
        </div>
        <h1 className="text-lg md:text-2xl font-light tracking-wide">{product.name}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-black leading-relaxed">
          <p className="text-2xl font-bold tracking-wide">
            {displayPrice !== null && displayPrice !== undefined
              ? formatPrice(displayPrice)
              : "--"}
            {isFlash && (
              <s className="ml-3 text-lg font-bold text-gray-900">
                {formatPrice(product.price)}
              </s>
            )}
            {!isFlash && product.old_price && (
              <s className="ml-3 text-lg font-bold text-gray-900">
                {formatPrice(product.old_price)}
              </s>
            )}
          </p>
          {isFlash ? (
            <span className="bg-red-600 text-white px-2 rounded font-semibold text-xs uppercase">
              VENTE FLASH
            </span>
          ) : (
            <span className="bg-black text-white px-2 rounded font-semibold text-xs uppercase">
              SOLDE
            </span>
          )}
        </div>
        <div className="mt-2 flex justify-center">
          <WhyThisPriceInfo />
        </div>
      </div>

      {/* SOCIAL PROOF LIVE */}
      <div className="flex justify-center mt-1 mb-0">
        <span className="flex items-center gap-2 text-[14px] font-medium text-[#bfa46f] bg-[#fff8e1] px-3 py-1.5 rounded-full border border-[#ffe066] shadow animate-pulse">
          <Users size={16} className="text-[#bfa46f]" />
          <span className="font-semibold">{viewers}</span>
          personnes consultent cette fiche en ce moment
        </span>
      </div>

      {/* SCARCITY + CTA ZONE */}
      {isLowStock && (
        <div className="flex justify-center items-center mt-2">
          {isUltraPanic ? (
            <span
              className="
                text-[16px] font-extrabold text-[#fff]
                px-5 py-2 rounded-xl bg-gradient-to-r from-[#b2003b] via-[#ff4655] to-[#ffd6d7] 
                border-2 border-[#d42a57] shadow-xl flex items-center gap-2 animate-pulse"
              style={{
                letterSpacing: "0.04em",
                boxShadow: "0 2px 22px 0 #ffcad1, 0 0 12px 1px #ffb1b6",
                textShadow: "0 2px 16px #fff, 0 0 8px #d42a57aa"
              }}
            >
              <AlertTriangle className="mr-2 w-5 h-5 text-white animate-bounce" />
              <b>Très demandé&nbsp;! Départ imminent</b>
              <span className="ml-2">
                &nbsp;—&nbsp;Plus que <b>{product.stock}</b> en stock&nbsp;!
              </span>
            </span>
          ) : (
            <span
              className="
                text-[16px] font-bold text-[#bfa46f] 
                px-4 py-2 rounded-full bg-[#fff8e1]/80 border border-[#ffe066] shadow
                flex items-center gap-2 animate-pulse"
              style={{
                letterSpacing: "0.04em"
              }}
            >
              <svg width="18" height="18" fill="none" viewBox="0 0 20 20">
                <circle cx="10" cy="10" r="9" stroke="#bfa46f" strokeWidth="2" fill="#fff8e1" />
                <path d="M10 5v5l3 3" stroke="#bfa46f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <b>Attention&nbsp;!</b> Il ne reste plus que <b>{product.stock}</b> exemplaire{product.stock > 1 ? "s" : ""} en stock.
            </span>
          )}
        </div>
      )}

      <section className="w-full">
        <div className="text-center flex ml-2">
          <Truck strokeWidth="1" className="lucide w-8 h-8 pb-1 mr-2" />
          <span className="text-sm font-medium py-1">Livraison gratuite</span>
        </div>
        <div className="text-center flex ml-2">
          <Smile strokeWidth="1" className="lucide w-8 h-8 pb-1 mr-2" />
          <span className="text-sm font-medium py-1">
            Satisfait ou remboursé 14j
          </span>
        </div>
        <div className="text-center flex ml-2">
          <ShieldCheck strokeWidth="1" className="lucide w-8 h-8 pb-1 mr-2" />
          <span className="text-sm font-medium py-1">Paiement sécurisé</span>
        </div>
      </section>

      <div className="space-y-4">
        {availableColors.length > 1 && (
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Couleur</h3>
            <ColorSelector
              colors={availableColors}
              defaultColor={color}
              onChange={handleColorChange}
            />
          </div>
        )}

        {isBag && !!product.sizes && (
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Dimensions</h3>
            {Array.isArray(product.sizes)
              ? product.sizes.join(" / ")
              : product.sizes}
          </div>
        )}

        {!isBag && availableSizes.length > 1 && (
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Taille</h3>
            <SizeSelector sizes={availableSizes} onChange={setSelectedSize} />
          </div>
        )}

        <div className="space-y-2">
          <h3 className="text-sm font-medium">Quantité</h3>
          <QuantitySelector value={quantity} onChange={setQuantity} min={1} max={10} />
        </div>
      </div>

      <div>
        <Button
          onClick={handleAddToCart}
          size="lg"
          className="w-full bg-black text-white py-4 font-medium flex items-center justify-center hover:bg-gray-900 transition-colors duration-200"
        >
          <ShoppingCart size={18} className="mr-2" />
          Ajouter au panier
        </Button>

        {bottomSlot && <div className="mt-4">{bottomSlot}</div>}

        <div className="flex flex-wrap gap-3 justify-center items-center mt-3 border-t border-gray-200 pt-3">
          <span className="text-xs text-gray-600 mr-3">Paiement sécurisé&nbsp;:</span>
          <div className="flex flex-wrap gap-2 sm:gap-3 justify-center items-center mt-3 border-t border-gray-200 pt-3">
            {[
              "cb", "visa", "mastercard", "maestro",
              "applepay", "googlepay", "klarna",
              "mollie", "paypal"
            ].map(name => (
              <img
                key={name}
                src={`/payment-methods/${name}.svg`}
                alt={name}
                className="h-7 sm:h-8 w-auto object-contain"
                loading="lazy"
              />
            ))}
          </div>
        </div>
      </div>

      <div className="py-2 text-sm text-gray-700 leading-relaxed">
        <p>{product.description}</p>
      </div>

      <AddToCartModal
        open={modalOpen}
        onClose={handleCloseModal}
        product={{
          name: product.name,
          image: product.image_url ?? "",
          price: typeof displayPrice === "number" ? displayPrice : product.price ?? 0,
          category: product.category_slug,
        }}
        goToCheckoutHref={`/${locale}/cart`}
        locale={locale}
      />

      <style>{`
        @media (max-width: 640px) {
          .animate-pulse { animation: pulse 1.3s cubic-bezier(.4,0,.6,1) infinite; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1 }
          50% { opacity: .55 }
        }
      `}</style>
    </div>
  );
}