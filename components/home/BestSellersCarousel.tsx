"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import "swiper/css";
import { ProductCard } from "@/components/products/product-card";
import type { Product } from "@/types/product";
import Link from "next/link";

interface BestSellersCarouselProps {
  products: Product[];
  locale: string;
}

export function BestSellersCarousel({ products, locale }: BestSellersCarouselProps) {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <motion.div className="w-full max-w-none px-0 sm:px-0" style={{ overflow: "visible" }}>
      <Swiper
        slidesPerView={1}
        spaceBetween={0}
        centeredSlides={true}
        modules={[Autoplay]}
        autoplay={{ delay: 2200, disableOnInteraction: false }}
        breakpoints={{
          640: {
            slidesPerView: 2.2,  // Tu peux mettre 2.5 ou 3 selon le rendu voulu
            spaceBetween: 24,
            centeredSlides: false,
          },
          1024: {
            slidesPerView: 4.2,
            spaceBetween: 28,
            centeredSlides: false,
          },
          1440: {
            slidesPerView: 5.2,
            spaceBetween: 32,
            centeredSlides: false,
          },
        }}
        style={{ paddingBottom: 18 }}
        className="!w-full !max-w-none"
      >
        {products.map((product, idx) => (
          <SwiperSlide
            key={product.id}
            className="flex justify-center items-stretch px-0"
            style={{ padding: 0, margin: 0 }}
          >
            <motion.div
              className="relative group"
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              whileHover={{ scale: 1.045, zIndex: 2 }}
              transition={{ type: "spring", stiffness: 200, damping: 18 }}
            >
              <div className="
                w-[93vw] max-w-[390px] sm:w-[250px] sm:max-w-[320px] md:w-[290px] md:max-w-[340px] 
                mx-auto min-h-[520px]
                transition-all duration-300
              ">
                <ProductCard product={product} carousel locale={locale} />
              </div>
              <AnimatePresence>
                {hovered === idx && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.2 }}
                    className="absolute left-1/2 -translate-x-1/2 bottom-6 z-20"
                  >
                    <Link
                      href={`/${locale}/products/${product.slug ?? product.id}`}
                      className="
                        bg-gradient-to-r from-[#bfa46f] to-[#fff2c4]
                        px-5 py-2 rounded-xl shadow-lg text-black
                        font-bold text-xs uppercase tracking-wide
                        hover:scale-105 hover:brightness-110 transition
                      "
                    >
                      Voir ce produit
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
              {product.stock <= 2 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="absolute top-3 right-3 bg-[#B76E79] text-white px-3 py-1 rounded-full text-xs font-bold shadow"
                >
                  Stock <span className="animate-pulse">limité</span>
                </motion.div>
              )}
            </motion.div>
          </SwiperSlide>
        ))}
      </Swiper>
    </motion.div>
  );
}
