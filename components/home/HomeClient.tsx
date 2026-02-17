"use client";

import { useMemo, type ReactNode } from "react";
import { motion } from "framer-motion";
import { HeroCarousel } from "@/components/home/hero-carousel";
import NewArrivalsSection from "@/components/NewArrivalsSection";
import HeroLifestyle from "@/components/HeroLifestyle";
import FAQ from "@/components/FAQ";
import TrustpilotBadge from "@/components/TrustpilotBadge";
import { ProductGrid6 } from "@/components/products/product-grid";
import { Package, Lock, Award, UserCheck, Diamond } from "lucide-react";
import FooterOverlayGlassmorph from "../FooterOverlayGlassmorph";
import AvisClientSlider from "@/components/home/AvisClientSlider";

// PATCH : HeroMedia
type HeroMedia = {
  url: string;
  name: string;
  type: "image" | "video";
};
type Product = any;

// PATCH : Ajout de children dans les props
type HomeClientProps = {
  heroImages: { url: string; name: string }[];
  pourElle: Product[];
  pourLui: Product[];
  locale: string;
  shop?: any; 
  children?: ReactNode;
};

export default function HomeClient({
  heroImages,
  pourElle,
  pourLui,
  locale,
  shop, 
  children, // PATCH
}: HomeClientProps) {
  // PATCH : On mappe pour injecter le type "image" | "video"
  const heroMedias: HeroMedia[] = useMemo(
    () =>
      heroImages.map((img) => ({
        ...img,
        type: img.url.endsWith(".mp4") ? "video" as const : "image" as const,
      })),
    [heroImages]
  );

  return (
    <div className="w-full min-h-screen font-sans bg-luxury-gold overflow-x-hidden pb-14">
      {/* HERO CAROUSEL */}
      <motion.div
        initial={{ opacity: 0, y: 48 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: "anticipate" }}
        className="w-full border-b border-gray-200 shadow-2xl overflow-hidden mb-10"
      >
        <HeroCarousel zone="Le luxe accessible à tous" images={heroMedias} />
      </motion.div>

      {/* -- CHILDREN SLOT pour le renderer dynamique (optionnel) -- */}
      {children}

      {/* TAGLINE ÉDITO / HERO */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 1, delay: 0.2, ease: "circOut" }}
        className="bg-gradient-to-b from-neutral-50/70 to-transparent py-10 px-4 text-center"
      >
        <div className="mb-3 flex justify-center">
          <span className="inline-block px-4 py-1 rounded-full text-xs tracking-widest font-semibold bg-[#f7e7c1]/80 text-[#a2854b] uppercase shadow-md">
            Nouvelle Collection 2025
          </span>
        </div>
        <h2 className="text-4xl md:text-6xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-[#c7a86a] via-[#fff7c1] to-[#96824a] drop-shadow-xl mb-3 uppercase tracking-tight leading-tight">
          ICONS LAST FOREVER
        </h2>
        <div className="w-20 h-1 rounded bg-gradient-to-r from-[#d4b483] via-[#fff7e1] to-[#bfa46f] mx-auto mb-8" />
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 1 }}
          className="max-w-2xl mx-auto text-neutral-700 text-lg md:text-xl mb-7 font-light leading-relaxed"
        >
          La mode, c’est du vécu, pas du défilé. Nos pièces naissent du choc des cultures, de l’art et de l’instinct.
          <br />Inspirées par le monde, conçues pour les vrais : ceux qui veulent tracer leur propre style sans jamais se trahir.
        </motion.p>
        <motion.a
          href="/fr/products"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.9, duration: 0.5 }}
          className="inline-block rounded-full px-8 py-3 font-bold bg-gradient-to-r from-[#c7a86a] via-[#f7e7c1] to-[#96824a] text-neutral-900 shadow-lg hover:scale-105 transition text-lg tracking-wide"
        >
          Découvrir la collection en solde
        </motion.a>
      </motion.section>

      {/* AVIS CLIENTS (SEUL SLIDER, SECTION HAUTE) */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 1, delay: 0.3, ease: "backOut" }}
        className="w-full flex justify-center my-12"
      >
        <AvisClientSlider />
      </motion.section>

      {/* NOUVEAUTÉS */}
      <motion.section
        initial={{ opacity: 0, y: 48 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, delay: 0.2 }}
        className="w-full px-2 sm:px-8 py-8"
      >
        <NewArrivalsSection />
      </motion.section>

      {/* POUR ELLE */}
      <motion.section
        initial={{ opacity: 0, y: 36 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.65 }}
        className="w-full my-8 px-2 sm:px-8"
      >
        <motion.a
          href="/categories/femme"
          whileHover={{ scale: 1.08 }}
          className="flex flex-col items-center justify-center mx-auto mb-8 text-4xl md:text-6xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-[#B76E79] via-[#D29DA0] to-[#F0C8CC] drop-shadow-lg"
        >
          <Diamond className="w-6 h-6 mb-2 text-[#D29DA0] animate-pulse" />
          POUR ELLE
          <span className="block mt-2 h-1 w-20 rounded-full bg-[#D29DA0]" />
        </motion.a>
        <div className="bg-[url('/images/carbon-fiber-light.svg')] bg-repeat bg-[length:120px] bg-gradient-to-br from-white/8 to-white/2 shadow-2xl p-6 sm:p-8 transition-transform hover:scale-[1.01] duration-300">
          <ProductGrid6 products={pourElle} locale={locale} />
        </div>
      </motion.section>

      {/* POUR LUI */}
      <motion.section
        initial={{ opacity: 0, y: 36 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.65, delay: 0.12 }}
        className="w-full my-14 px-2 sm:px-8"
      >
        <motion.a
          href="/categories/homme"
          whileHover={{ scale: 1.08 }}
          className="flex flex-col items-center justify-center mx-auto mb-8 text-4xl md:text-6xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-[#0F3D2E] via-[#ccc9c9] to-[#69A98A] drop-shadow-lg"
        >
          <Diamond className="w-6 h-6 mb-2 text-[#d8b86a] animate-pulse" />
          POUR LUI
          <div className="w-16 h-1 rounded-xl bg-gradient-to-r from-[#d8b86a] via-[#ffe6a4] to-[#bfa46f]" />
        </motion.a>
        <div className="bg-[url('/images/carbon-fiber-light.svg')] bg-repeat bg-[length:120px] bg-gradient-to-br from-white/8 to-white/2 shadow-2xl p-6 sm:p-8 transition-transform hover:scale-[1.01] duration-300">
          <ProductGrid6 products={pourLui} locale={locale} />
        </div>
      </motion.section>

      {/* LIFESTYLE */}
      <motion.section
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.65, delay: 0.11 }}
        className="w-full px-2 sm:px-8 py-10"
      >
        <HeroLifestyle />
      </motion.section>

      {/* PROMESSES sticky glassmorph */}
      <motion.section
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, delay: 0.14 }}
        className="w-full flex flex-wrap text-[#232526] justify-center items-center gap-6 bg-[#efeae0] py-6 sticky top-0 z-20"
      >
        {[
          { Icon: Package, label: "Livraison gratuite" },
          { Icon: Lock, label: "Paiement sécurisé" },
          { Icon: Award, label: "Satisfait ou remboursé 14 j" },
          { Icon: UserCheck, label: "80 000+ clients" },
        ].map(({ Icon, label }, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.18 + i * 0.09, duration: 0.5 }}
            className="text-center px-3"
          >
            <Icon
              strokeWidth={2.2}
              className="w-8 h-8 md:w-16 md:h-16 mx-auto pb-1 text-[#bfa46f]"
            />
            <span className="text-base font-semibold tracking-wide">{label}</span>
          </motion.div>
        ))}
      </motion.section>

      {/* TRUSTPILOT + chiffres clés (PAS DE SLIDER ICI) */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, delay: 0.17 }}
        className="w-full px-2 sm:px-8 py-20"
      >
        <div className="w-full text-3xl md:text-4xl font-serif font-extrabold text-center mb-10 text-[#232526]" style={{ letterSpacing: "0.08em", lineHeight: 1.5 }}>
          Apprécié par des milliers de clients dans le monde entier
          <div className="w-full flex justify-center mt-4">
            <div className="w-16 h-1 rounded-xl bg-gradient-to-r from-[#d8b86a] via-[#ffe6a4] to-[#bfa46f]" />
          </div>
          <div className="text-base font-medium text-[#bfa46f] mt-2">
            <span>+4 500 avis 5★ — Trustpilot & clients certifiés</span>
          </div>
        </div>
        <div className="relative z-10 flex flex-col items-center justify-center">
          <TrustpilotBadge reviews={[]} />
        </div>
      </motion.section>

      {/* FAQ */}
      <motion.section
        initial={{ opacity: 0, y: 36 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.19 }}
        viewport={{ once: true }}
        className="w-full px-2 sm:px-8 py-20 relative overflow-hidden"
      >
        <div aria-hidden className="absolute inset-0 pointer-events-none" style={{ backgroundImage: "url('/images/carbon-fiber-light.svg')", backgroundSize: "110px", opacity: 0.05 }} />
        <div className="relative z-10 w-full text-3xl md:text-4xl font-serif font-extrabold text-center mb-10 text-[#232526]" style={{ letterSpacing: "0.08em", lineHeight: 1.5 }}>
          Questions fréquentes
          <div className="w-full flex justify-center mt-4">
            <div className="w-16 h-1 rounded-xl" style={{ background: "linear-gradient(to right, #d8b86a, #ffe6a4, #bfa46f)" }} />
          </div>
        </div>
        <div className="relative z-10 bg-white/6 border border-[#bfa46f]/10 shadow-xl p-6 sm:p-8 rounded-none backdrop-blur-md">
          <FAQ className="text-[#232526] [&_*]:text-[#232526] [&_*]:font-sans" />
        </div>
      </motion.section>

      {/* Overlay footer glassmorph */}
      <FooterOverlayGlassmorph />
    </div>
  );
}
