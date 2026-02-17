"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef, useEffect, useState } from "react";
import { Product } from "@/types/product";
import { Card, CardContent } from "@/components/ui/card";
import { FlashSaleTimer } from "@/components/products/FlashSaleTimer";
import { Sparkles } from "lucide-react";
import FourInstallments from "@/components/products/FourInstallments";
import { sanitizeImageUrl } from "@/lib/utils";
import gsap from "gsap";

interface ProductCardProps {
  product: Product;
  locale: string;
  carousel?: boolean;
}

export function ProductCard({ product, locale, carousel }: ProductCardProps) {
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const isFlash =
    typeof product.price_flash === "number" &&
    !isNaN(product.price_flash) &&
    product.price_flash > 0 &&
    product.price_flash < product.price;

  // On ne calcule isNew que si monté pour éviter les erreurs d'hydratation si le temps change
  const isNew =
    isMounted &&
    product.created_at &&
    new Date().getTime() - new Date(product.created_at).getTime() < 7 * 24 * 60 * 60 * 1000;
  const isBest = product.is_best_seller;
  const isUltraLimited = typeof product.stock === "number" && product.stock <= 2;

  const displayPrice = isFlash ? product.price_flash : product.price;

  const flashRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (isFlash && flashRef.current) {
      gsap.fromTo(
        flashRef.current,
        { boxShadow: "0 0 0px 0 #ffe066", scale: 1 },
        {
          boxShadow: "0 0 30px 7px #ffe066",
          scale: 1.09,
          duration: 0.7,
          yoyo: true,
          repeat: 1,
          ease: "power1.inOut",
        }
      );
    }
  }, [isFlash]);

  // --- IMAGE HOVER anim gold ---
  const imageRef = useRef<HTMLDivElement>(null);
  const handleImageHover = () => {
    if (imageRef.current) {
      gsap.to(imageRef.current, {
        boxShadow: "0 0 30px 6px #ffe066",
        scale: 1.045,
        duration: 0.35,
        ease: "power2.out",
      });
    }
  };
  const handleImageLeave = () => {
    if (imageRef.current) {
      gsap.to(imageRef.current, {
        boxShadow: "0 0 0px 0 #ffe066",
        scale: 1,
        duration: 0.35,
        ease: "power2.inOut",
      });
    }
  };

  return (
    <Card
      className={`
        flex flex-col h-full hover:shadow-2xl transition-shadow
        relative overflow-hidden rounded-2xl
        bg-white/95
        w-full shadow-lg
        ${carousel
          ? "mx-2 min-w-[200px] max-w-[260px] sm:min-w-[250px] sm:max-w-[320px] flex-shrink"
          : "min-w-[94vw] max-w-[99vw] sm:min-w-[280px] sm:max-w-[400px]"}
      `}
      style={{
        aspectRatio: "0.69/1",
        margin: carousel ? undefined : "auto",
        minHeight: 520,
        maxHeight: 720,
      }}
    >
      <Link
        href={`/${locale}/products/${product.slug ?? product.id}`}
        className="
          relative block w-full
          h-[66vw] min-h-[200px] max-h-[370px]
          sm:h-[290px] sm:min-h-[260px] sm:max-h-[390px]
          md:max-h-[410px] rounded-t-2xl overflow-hidden
        "
        style={{ background: "#F7F4EA" }}
      >
        {/* ----------- RUBAN VENTE FLASH ---------- */}
        {isFlash && (
          <div className="absolute top-0 left-0 flex items-center z-20 px-3 pt-2">
            <div className="flex items-center bg-gradient-to-r from-[#ffefb6] via-[#bfa46f] to-[#ffefb6] py-0.5 px-2 rounded-md">
              <Sparkles className="w-3 h-3 mr-1 text-[#bfa46f]" />
              <span
                ref={flashRef}
                className="text-[12px] sm:text-[13px] font-black tracking-wider text-[#674d1b] uppercase drop-shadow px-1"
                style={{
                  borderRadius: 8,
                  background: "transparent",
                  boxShadow: "0 0 0px 0 #ffe066",
                  transition: "box-shadow 0.3s, scale 0.3s",
                  display: "inline-block",
                  letterSpacing: 1.1,
                }}
              >
                VENTE FLASH
              </span>
            </div>
          </div>
        )}

        {/* ----------- TIMER FLASH : EN BAS À DROITE ---------- */}
        {isFlash && product.flash_ends_at && (
          <div className="absolute bottom-3 right-3 z-30">
            <div
              className="flex items-center rounded-lg px-2.5 py-1 border border-[#ffe066] shadow-sm"
              style={{
                background: "linear-gradient(90deg, #fffde6 65%, #ffe06624 100%)",
                color: "#ad8300",
                fontWeight: 700,
                fontSize: 13,
                letterSpacing: "0.05em",
                minWidth: 62,
                boxShadow: "0 2px 10px 0 #ffe06644",
                textShadow: "0 0 3px #fff9c2, 0 0 7px #ffe06690",
                animation: "pulse-gold 1.7s infinite",
              }}
            >
              <FlashSaleTimer endsAt={product.flash_ends_at} showLabel={false} />
            </div>
            <style>{`
              @keyframes pulse-gold {
                0% { box-shadow: 0 0 7px 0 #ffe06690; }
                50% { box-shadow: 0 0 16px 5px #ffe066cc; }
                100% { box-shadow: 0 0 7px 0 #ffe06690; }
              }
            `}</style>
          </div>
        )}

        {/* ----------- BADGE BEST SELLER en haut à droite sur image ---------- */}
        {isBest && (
          <span
            className="absolute top-3 right-3 sm:top-4 sm:right-4 bg-[#fff8e1] text-[#bfa46f] font-black text-[10px] sm:text-xs px-2 py-1 rounded shadow-lg uppercase tracking-wider border border-[#bfa46f] z-30"
            style={{
              letterSpacing: 1.3,
              filter: "drop-shadow(0 0 7px #ffe06690)",
              minWidth: 60,
              textAlign: "center",
            }}
          >
            BEST SELLER
          </span>
        )}

        {/* ----------- BADGES DYNAMIQUES SOUS LE RUBAN ---------- */}
        <div className="absolute left-0 right-0 flex justify-between z-10 px-3 pt-[45px] gap-2">
          {isUltraLimited && (
            <span
              className="bg-[#fff8e1] text-[#b76e79] font-extrabold text-[9px] sm:text-xs px-2 py-0.5 rounded-md shadow-lg uppercase tracking-wider animate-pulse border border-[#b76e79] max-w-[70px] text-center"
              style={{ lineHeight: 1.25 }}
            >
              ULTRA LIMITÉ
            </span>
          )}
          {isNew && (
            <span
              className="bg-[#fff8e1] text-[#bfa46f] font-extrabold text-[9px] sm:text-xs px-2 py-0.5 rounded-md shadow-lg uppercase tracking-wider border border-[#bfa46f] max-w-[70px] text-center"
              style={{ lineHeight: 1.25 }}
            >
              NOUVEAU
            </span>
          )}
        </div>

        {/* ----------- RUBAN SOLDE si pas flash ---------- */}
        {!isFlash && product.old_price && (
          <div className="absolute top-0 left-0 w-full flex items-center justify-center z-20">
            <div className="flex w-full items-center justify-center bg-black/90 py-2 rounded-t-2xl">
              <span className="text-[13px] sm:text-[14px] font-bold tracking-wide text-white uppercase">SOLDE</span>
            </div>
          </div>
        )}

        {/* --- BADGE STOCK LIMITÉ (si non flash) en bas à gauche --- */}
        {!isFlash && isUltraLimited && (
          <span
            className="absolute bottom-3 left-3 bg-[#B76E79] text-white px-3 py-1 rounded-full text-xs font-bold shadow"
          >
            Stock <span className="animate-pulse">limité</span>
          </span>
        )}

        {/* --- IMAGE --- */}
        <div
          ref={imageRef}
          className="w-full h-full relative transition duration-300"
          onMouseEnter={handleImageHover}
          onMouseLeave={handleImageLeave}
        >
          <Image
            src={sanitizeImageUrl(product.image_url)}
            alt={product.name}
            fill
            className="object-contain transition-transform hover:scale-105 duration-200"
            sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 27vw"
            style={{ padding: "1rem 0 1.3rem 0" }}
          />
        </div>
      </Link>

      <CardContent className="flex flex-col flex-1 px-6 py-4 space-y-2 justify-between">
        <div className="flex flex-col flex-grow justify-start">
          <Link
            href={`/${locale}/products/${product.slug ?? product.id}`}
            className=""
          >
            <h3 className="font-light text-lg sm:text-xl line-clamp-3 min-product-size text-center mb-1 mt-2">
              {product.name}
            </h3>
          </Link>
          {product.brand && (
            <p className="text-xs uppercase tracking-wider text-[#bfa46f] font-bold text-center mb-1">
              {product.brand}
            </p>
          )}
          <p className="text-xs text-gray-400 text-center mb-1 font-semibold">
            Livraison 24h-48H · Retours offerts
          </p>
          <div className="flex items-baseline gap-2 text-center justify-center">
            <span className="text-black font-bold text-[22px] sm:text-[24px]">
              {Number(displayPrice).toFixed(2)}€
              {isFlash && (
                <s className="text-xs sm:text-sm ml-2 text-gray-900 font-bold">
                  {Number(product.price).toFixed(2)}€
                </s>
              )}
              {!isFlash && product.old_price && (
                <s className="text-xs sm:text-sm ml-2 text-gray-900 font-bold">
                  {Number(product.old_price).toFixed(2)}€
                </s>
              )}
            </span>
          </div>
        </div>
        {/* ----------- MODULE 4X SANS FRAIS ----------- */}
        <div className="flex-none mt-3 mb-1">
          <FourInstallments price={Number(displayPrice)} />
        </div>
      </CardContent>
    </Card>
  );
}
