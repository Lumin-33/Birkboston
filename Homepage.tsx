'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { motion } from 'framer-motion';
import NavigationBar from '@/components/ui/NavigationBar';
import PaymentMethods from '@/components/payment-methods';
import VideoReels from '@/components/home/VideoReels';
import { default_colors } from './index';
import { ArrowRight, Check } from 'lucide-react';
import type { Review } from '@/types/supabase.types';
import GlobalFooter from './layout/GlobalFooter';
import FaqSection from './section/Faq';
import Portal from './section/Protal';
import ProductShowcase from './section/ModalProduct';
import ShopTemplateRenderer from '../ShopTemplateRenderer';
import PrincipalMarques from './section/PrincipalMarques';
import TestimonialsStats from './section/TestimonualsStats';
import ResultsSection from './section/TestimonualsStats';
import DeliveryAndGuarantees from './section/DeliveryGaranted';
import ModalProduct from './section/ModalProduct';
import ProductModal from './section/ModalProduct';
import MyDeliverySteps from '@/components/cart/MyDeliverySteps';
import PaymentMethodsSolena from './section/PaymentMethodsSolena';
import { openCart } from './utils/openCart';
import ProductQuickViewShowcase from './section/ProduitQuickViewProduct';
import ProductCard from './section/ProductCard';
import CartDrawerMount from '@/components/cart/CartDrawerMount';
import { Montserrat } from "next/font/google";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"], // choisis les graisses dont tu as besoin
  variable: "--font-montserrat",
});


type NavbarSettings = {
  logoUrl?: string;
  cartItemCount?: number;
  navLinks?: { label: string; href: string }[];
};

/* ========================
   Stars (étoiles réelles) 
   ======================== */

const STAR_GOLD = '#F5B301';
const STAR_EMPTY = '#E5E7EB';

function Star({
  fraction = 1,
  size = 16,
  color = STAR_GOLD,
  emptyColor = STAR_EMPTY,
}: {
  fraction?: number;
  size?: number;
  color?: string;
  emptyColor?: string;
}) {
  const frac = Math.max(0, Math.min(1, fraction || 0));
  return (
    <span
      className="relative inline-block align-middle"
      style={{ width: size, height: size }}
      aria-hidden
    >
      {/* étoile vide */}
      <svg
        viewBox="0 0 20 20"
        width={size}
        height={size}
        fill={emptyColor}
        className="absolute inset-0"
      >
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l-1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>

      {/* remplissage partiel */}
      <span
        className="absolute inset-y-0 left-0 overflow-hidden"
        style={{ width: `${frac * 100}%` }}
      >
        <svg viewBox="0 0 20 20" width={size} height={size} fill={color}>
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l-1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      </span>
    </span>
  );
}

function Stars({
  value,
  size = 16,
  color = STAR_GOLD,
  emptyColor = STAR_EMPTY,
  gapClass = 'gap-1',
}: {
  value: number;
  size?: number;
  color?: string;
  emptyColor?: string;
  gapClass?: string;
}) {
  return (
    <div className={`flex items-center ${gapClass}`} aria-label={`${value}/5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={size}
          color={color}
          emptyColor={emptyColor}
          fraction={value - i}
        />
      ))}
    </div>
  );
}

/* ========================
        Homepage
   ======================== */

export default function BirkBostonHomepage({
  themeConfig,
  shop,
  locale,
}: {
  themeConfig?: {
    colors?: { primary?: string; secondary?: string };
    components?: string[];
    template?: string;
  };
  shop: {
    slug: string;
    name?: string;
    reviews?: Review[];
    settings?: {
      navbar?: NavbarSettings;
      videoReels?: { cover?: string; src?: string; href?: string }[];
    };
  };
  locale: string;
}) {

  // const productsCarouselRef = useRef<HTMLDivElement>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // gestion de produit
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);

  // index pour chaque carousel
  const [carouselIndexUrbain, setCarouselIndexUrbain] = useState(0);
  const [carouselIndexDetente, setCarouselIndexDetente] = useState(0);

  // refs séparés
  const railRefUrbain = useRef<HTMLDivElement>(null);
  const railRefDetente = useRef<HTMLDivElement>(null);

  // effet pour Chaleur Urbaine
  useEffect(() => {
    const el = railRefUrbain.current;
    if (!el) return;

    const onScroll = () => {
      const items = Array.from(el.children) as HTMLElement[];
      if (!items.length) return;

      const center = el.scrollLeft + el.clientWidth / 2;

      let closestIndex = 0;
      let closestDistance = Infinity;

      items.forEach((item, i) => {
        const itemCenter = item.offsetLeft + item.clientWidth / 2;
        const distance = Math.abs(center - itemCenter);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = i;
        }
      });

      setCarouselIndexUrbain(closestIndex);
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // effet pour Détente Chic
  useEffect(() => {
    const el = railRefDetente.current;
    if (!el) return;

    const onScroll = () => {
      const items = Array.from(el.children) as HTMLElement[];
      if (!items.length) return;

      const center = el.scrollLeft + el.clientWidth / 2;

      let closestIndex = 0;
      let closestDistance = Infinity;

      items.forEach((item, i) => {
        const itemCenter = item.offsetLeft + item.clientWidth / 2;
        const distance = Math.abs(center - itemCenter);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = i;
        }
      });

      setCarouselIndexDetente(closestIndex);
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);


  // Couleurs
  const WHITE = '#ffffff';
  const BROWN = themeConfig?.colors?.secondary ?? '#C4A484';
  const colors = { ...default_colors, primary: WHITE, secondary: BROWN };

  const { logoUrl = '', cartItemCount = 0, navLinks = [] } = shop.settings?.navbar ?? {};

  useEffect(() => {
    if (!rootRef.current) return;
    gsap.fromTo(rootRef.current, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' });
    gsap.utils.toArray<HTMLElement>('.reveal').forEach((el, i) => {
      gsap.fromTo(el, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, delay: 0.05 * i, ease: 'power2.out' });
    });
  }, []);

  // Avis -> normalisation simple
  type TrustReview = { id: string; author: string; text: string; rating: number; verified?: boolean; image?: string };
  const trustReviews: TrustReview[] = useMemo(() => {
    const src = (shop as any)?.reviews;
    if (Array.isArray(src) && src.length) {
      return src.map((r: any, i: number) => ({
        id: r.id ?? `rev-${i}`,
        author: r.author ?? r.name ?? 'Client',
        text: r.text ?? r.comment ?? '',
        rating: Number(r.rating ?? 5),
        verified: r.verified ?? true,
        image: r.image ?? r.photoUrl ?? '/images/women-fashion.jpg',
      }));
    }
    return [
      { id: 'r1', author: 'Catherine.S', verified: true, rating: 5, text: 'Authentiques, super bien emballées et livraison rapide. Qualité au rendez-vous, confort top !', image: '/avis/boston-suede1.jpeg' },
      { id: 'r2', author: 'Charlotte.D', verified: true, rating: 5, text: "Je n'arrivais pas à croire le rapport qualité/prix. Service client réactif. Très satisfaite !", image: '/avis/boston-suede2.jpeg' },
      { id: 'r3', author: 'jenny.L', verified: true, rating: 5, text: 'Commande sans souci, produit conforme et très confortable. Je recommande les yeux fermés !', image: '/avis/boston-suede3.jpeg' },
      { id: 'r4', author: 'Nadia.S', verified: true, rating: 4.7, text: 'Découverte via pub, aucune déception : emballage soigné, qualité impeccable. Merci !', image: '/avis/boston-suede4.jpeg' },
    ];
  }, [shop]);

  const reels = Array.isArray(shop.settings?.videoReels) ? shop.settings.videoReels.slice(0, 4) : [];

  // Grille produits (liste complète)
  const [products, setProducts] = useState<any[]>([]);
  const [Secondproducts, setSecondProducts] = useState<any[]>([]);

  // Format prix EUR
  const formatEUR = (v?: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return '';
    try {
      return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);
    } catch {
      return `${n.toFixed(2)} €`;
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/products/by-shop/${shop.slug}?list=1&limit=48&is_active=1`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        const list = Array.isArray(data?.items) ? data.items : [];
        if (mounted) {
          setProducts(list);
          setSecondProducts(list);
        }

      } catch {
        if (mounted) setProducts([]);
      }
    })();
    return () => { mounted = false; };
  }, [shop.slug]);

  // Scroll vers la vitrine produit
  const scrollToShowcase = (e?: React.MouseEvent<HTMLAnchorElement>) => {
    e?.preventDefault?.();
    const el = document.getElementById('product-showcase-anchor');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else window.location.hash = 'product-showcase-anchor';
  };

  // Sélection produit -> MAJ URL via Next Router (+ event), puis scroll
  const selectProductAndScroll = (p: any, anchorId = 'product-showcase-anchor') => {
    const slug = p?.slug || p?.id;
    if (slug && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('p', String(slug));
      url.searchParams.set('view', 'product'); // si tu l'utilises pour switcher la vue
      router.replace(`${url.pathname}?${url.searchParams.toString()}${url.hash}`, { scroll: false });

      // notifier (optionnel si tu écoutes encore cet event)
      window.dispatchEvent(new CustomEvent('showcase:select', { detail: { product: p, slug } }));
    }
    const el = document.getElementById(anchorId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else window.location.hash = anchorId;
  };

  const totalReviews = trustReviews.length;
  const avgRating = totalReviews
    ? Math.round((trustReviews.reduce((s, r) => s + Number(r.rating || 0), 0) / totalReviews) * 10) / 10
    : 0;
  const distByStar = [5, 4, 3, 2, 1].map((star) =>
    trustReviews.filter((r) => Math.round(Number(r.rating || 0)) === star).length
  );
  const recommendPct = totalReviews
    ? Math.round((trustReviews.filter((r) => Math.round(Number(r.rating || 0)) >= 4).length / totalReviews) * 100)
    : 0;

  const UI_MIN_REVIEWS = 2500;
  const uiTotalReviews = Math.max(totalReviews, UI_MIN_REVIEWS);
  const MIN_SAMPLE_FOR_PCT = 50;
  const showRecommendPct = totalReviews >= MIN_SAMPLE_FOR_PCT;

  return (
    <>
      <NavigationBar
        logoUrl={logoUrl}
        homeHref={`/${locale}/home`}
        links={navLinks}
        cartItemCount={cartItemCount}
        onCartClick={() => { openCart() }}
      />
      <div
        ref={rootRef}
        style={{ backgroundColor: WHITE, backgroundAttachment: 'fixed' }}
        className={`${montserrat.variable} font-sans min-h-screen text-neutral-900 bg-white`}
      >
        {/* HERO */}

        <section className="reveal relative w-full bg-white ">
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <motion.img
              src="/images/hero-birk.jpeg"
              alt="Boston Suede"
              initial={{ scale: 1.1, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1.2, ease: "easeOut" }}
              className="w-full h-[520px] sm:h-[640px] object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-white via-white/70 to-black/20" />
            <div className="absolute inset-0 flex items-end justify-center">
              <div className="w-full max-w-4xl px-4 pb-12 text-center">
                <motion.h1
                  className="text-3xl md:text-5xl font-black tracking-tight text-neutral-900"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.8, delay: 0.3 }}
                >
                  Confort naturel au quotidien
                </motion.h1>
                <motion.p
                  className="text-sm md:text-lg mt-4 text-neutral-700"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.8, delay: 0.6 }}
                >
                  Des sabots pensés pour durer — style épuré, bien-être assuré.
                </motion.p>
                <motion.div
                  className="mt-8 flex items-center justify-center gap-3"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.8, delay: 0.9 }}
                >
                  <a
                    href="#product-showcase-anchor"
                    onClick={scrollToShowcase}
                    className="inline-flex items-center justify-center rounded-full px-7 py-3 font-semibold text-white shadow-lg transition hover:opacity-90"
                    style={{ backgroundColor: BROWN }}
                  >
                    Découvrir maintenant
                  </a>
                </motion.div>
              </div>
            </div>
          </div>
        </section>


        {/* VALEURS + GRILLE */}
        <section className="reveal max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-12 sm:py-16 bg-white">
          <section className="reveal max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 bg-white">
            <motion.div
              className="text-center max-w-2xl mx-auto mb-14"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              viewport={{ once: true }}
            >
              <p className=' my-2'>le confort notre priorité</p>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-neutral-900">
                Le plaisir de marcher naturellement
              </h2>
              <div className=' w-full flex justify-center items-center'>
                <div style={{ backgroundColor: BROWN }} className='h-2 rounded-full w-20'></div>
              </div>
              <p className="mt-4 text-base sm:text-lg md:text-xl text-neutral-600">
                Une alliance parfaite entre confort durable et style intemporel,
                pensée pour vous accompagner chaque jour.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
              <motion.div
                className="order-2 md:order-1"
                initial={{ opacity: 0, x: -40 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.9, ease: "easeOut" }}
                viewport={{ once: true }}
              >
                <p className="text-neutral-700 leading-relaxed text-center md:text-left text-lg">
                  Chez <b>Soléna</b>, chaque paire est conçue pour un confort absolu,
                  sans jamais faire de compromis sur l’élégance.
                </p>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
                  {[
                    "Confort anatomique longue durée",
                    "Idéal maison & extérieur",
                    "Respirant — anti-transpiration",
                    "Parfait pour marcher, chiller, voyager",
                  ].map((t) => (
                    <li key={t} className="flex items-start gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-100">
                        <Check className="h-4 w-4" style={{ color: BROWN }} />
                      </span>
                      <span className="text-base text-neutral-800">{t}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>

              <motion.div
                className="order-1 md:order-2 flex size-full justify-center"
                initial={{ opacity: 0, x: 40 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.9, ease: "easeOut" }}
                viewport={{ once: true }}
              >
                <div className="rounded-3xl overflow-hidden border border-neutral-200 shadow-md hover:shadow-xl transition duration-500">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/plaisir-birk.jpeg"
                    alt="Birk Boston"
                    className="w-full h-[400px] sm:h-[480px] md:h-[520px] object-cover hover:scale-[1.05] transition-transform duration-700"
                  />
                </div>
              </motion.div>
            </div>
          </section>


        </section>

        {/* Grille produits */}
        <div className="mt-16">
          <h3 className="text-2xl sm:text-4xl font-black text-center text-neutral-900">
            Chaleur Urbaine
          </h3>
          {/* Carousel DaisyUI responsive avec flèches + indicateurs */}
          <div className="mt-10">
            {products.length === 0 ? (
              <div className="text-center text-neutral-500 py-12">
                <span className="loading loading-spinner loading-lg"></span>
                <span className="loading loading-spinner loading-lg"></span>
                <span className="loading loading-spinner loading-lg"></span>
              </div>
            ) : (
              <div className="relative">
                {/* Rail carousel */}
                <div
                  ref={railRefUrbain}
                  id="products-carousel-urbain"
                  className="carousel w-full gap-4 overflow-y-hidden scroll-smooth"
                >
                  {products.map((p, i) => {
                    const slug = p?.slug || p?.id || `p-${i}`;
                    const img =
                      (typeof p?.image_url === "string" && p.image_url) ||
                      (Array.isArray(p?.images) &&
                        (p.images[0]?.url || p.images[0])) ||
                      "/images/boston-mauve.png";
                    // const title = p?.name || "Produit";
                    // const price = Number(p?.price ?? 0);
                    // const avis = p?.reviewscount
                    // const old_price = p?.old_price
                    // const review_count = p?.review_count

                    return (
                      <ProductCard
                        key={p.slug || p.id || `p-${i}`}
                        index={i}
                        product={p}
                        colorPrimary={BROWN}                // 👈 ta couleur secondaire
                        onSelect={selectProductAndScroll}   // 👈 pour scroll/voir le produit
                        onQuickView={setSelectedProduct}    // 👈 pour ouvrir la modal
                      />
                    );
                  })}
                </div>



                {/* Indicateurs */}
                <div className="flex justify-center gap-2 mt-4">

                  {/* Flèches */}
                  <button
                    onClick={() => {
                      const el = document.getElementById("products-carousel-urbain");
                      if (el) el.scrollBy({ left: -el.clientWidth, behavior: "smooth" });
                    }}
                    className="btn btn-circle btn-ghost  left-2 top-1/2 -translate-y-1/2 z-10"
                  >
                    ❮
                  </button>

                  <button
                    onClick={() => {
                      const el = document.getElementById("products-carousel-urbain");
                      if (el) el.scrollBy({ left: el.clientWidth, behavior: "smooth" });
                    }}
                    className="btn btn-circle btn-ghost  right-2 top-1/2 -translate-y-1/2 z-10"
                  >
                    ❯
                  </button>

                </div>
              </div>
            )}
          </div>
        </div>

        <ProductModal
          open={!!selectedProduct}
          onClose={() => setSelectedProduct(null)}
          title={selectedProduct?.name || 'Produit'}
        >
          {selectedProduct && (
            <ProductQuickViewShowcase product={selectedProduct} />
          )}

          {/* Voir détails complet de la page */}
          <div className="pt-6">
            <a
              href="#product-showcase-anchor"
              className="text-indigo-600 flex items-center justify-center gap-1 font-medium"
              onClick={(e) => {
                e.preventDefault();
                selectProductAndScroll(selectedProduct); // 👈 on utilise ton helper
              }}
            >
              Afficher tous les détails <ArrowRight size={18} />
            </a>
          </div>
        </ProductModal>



        {/* DETENTE EN CLICK */}

        <section className="reveal max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-12 sm:py-16 bg-white">
          <h1 className=' text-2xl font-black text-center md:text-4xl '>Détente Chic</h1>
          <div className="mt-10">
            {products.length === 0 ? (
              <div className="text-center text-neutral-500 py-12">
                <span className="loading loading-spinner loading-lg"></span>
                <span className="loading loaFding-spinner loading-lg"></span>
                <span className="loading loading-spinner loading-lg"></span>
              </div>
            ) : (
              <div className="relative">
                {/* Rail carousel */}
                <div
                  ref={railRefDetente}
                  id="products-carousel-detente"
                  className="carousel w-full gap-4 overflow-y-hidden scroll-smooth"
                >
                  {Secondproducts
                    .sort(() => Math.random() - 0.5)
                    .slice(0, 4)
                    .map((p, i) => {
                      const slug = p?.slug || p?.id || `p-${i}`;
                      const img =
                        (typeof p?.image_url === "string" && p.image_url) ||
                        (Array.isArray(p?.images) &&
                          (p.images[0]?.url || p.images[0])) ||
                        "/images/boston-mauve.png";
                      const title = p?.name || "Produit";
                      const price = Number(p?.price ?? 0);
                      const old_price = p?.old_price
                      const review_count = p?.review_count
                      return (
                        <ProductCard
                          key={p.slug || p.id || `p-${i}`}
                          index={i}
                          product={p}
                          colorPrimary={BROWN}                // 👈 ta couleur secondaire
                          onSelect={selectProductAndScroll}   // 👈 pour scroll/voir le produit
                          onQuickView={setSelectedProduct}    // 👈 pour ouvrir la modal
                        />
                      );
                    })}F
                </div>



                {/* Indicateurs */}
                <div className="flex justify-center gap-2 mt-4">

                  {/* Flèches */}
                  <button
                    onClick={() => {
                      const el = document.getElementById("products-carousel-detente");
                      if (el) el.scrollBy({ left: -el.clientWidth, behavior: "smooth" });
                    }}
                    className="btn btn-circle btn-ghost  left-2 top-1/2 -translate-y-1/2 z-10"
                  >
                    ❮
                  </button>

                  <button
                    onClick={() => {
                      const el = document.getElementById("products-carousel-detente");
                      if (el) el.scrollBy({ left: el.clientWidth, behavior: "smooth" });
                    }}
                    className="btn btn-circle btn-ghost  right-2 top-1/2 -translate-y-1/2 z-10"
                  >
                    ❯
                  </button>

                </div>
              </div>
            )}
          </div>
          {/*  */}
        </section>

        {/* REELS */}
        {reels.length > 0 && (
          <section className="reveal bg-white">
            <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-10 [&_button]:hidden [&_[role='button']]:hidden">
              <VideoReels
                className="bg-white rounded-2xl border border-neutral-100"
                title="La paire tendance de la saison"
                items={reels
                  .map((r: any, i: number) => ({
                    id: String(r?.id ?? `reel-${i}`),
                    src: r?.src || r?.href || '',
                    poster: r?.cover,
                    title: r?.title ?? undefined,
                    mutedDefault: true,
                  }))
                  .filter((it) => !!it.src)}
              />
            </div>
          </section>
        )}

        {/* PRINCIPALES MARQUES */}

        <PrincipalMarques />

        {/* RESULTATS SECTION */}

        <ResultsSection />

        {/* GARANTIE */}

        <DeliveryAndGuarantees />



        {/* AVIS */}
        <section className="reveal bg-white">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-10 sm:py-14">
            <h3 className="text-2xl sm:text-3xl font-black text-center">Avis Clients</h3>
            <p className="text-center text-neutral-600 mt-2">
              + de {uiTotalReviews.toLocaleString('fr-FR')} avis vérifiés
            </p>

            <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* LEFT */}
              <aside className="lg:col-span-4">
                <div className="rounded-2xl border border-neutral-100 bg-white p-6 lg:sticky lg:top-24">
                  <div className="flex items-end gap-3">
                    <div className="text-4xl font-black leading-none">
                      {avgRating}
                      <span className="text-base text-neutral-500">/5</span>
                    </div>
                    <Stars value={avgRating} size={18} gapClass="gap-1" />
                  </div>
                  <p className="text-sm text-neutral-600 mt-1">
                    {uiTotalReviews.toLocaleString('fr-FR')} avis
                    {showRecommendPct && ` • ${recommendPct}% recommandent`}
                  </p>

                  {/* Répartition */}
                  <div className="mt-5 space-y-2">
                    {[5, 4, 3, 2, 1].map((star, idx) => {
                      const count = distByStar[idx];
                      const pct = totalReviews ? Math.round((count / totalReviews) * 100) : 0;
                      return (
                        <div key={star} className="flex items-center gap-2 text-xs">
                          <span className="w-10 shrink-0">{star}★</span>
                          <div className="h-2 flex-1 rounded-full bg-neutral-100 overflow-hidden">
                            <div className="h-full" style={{ width: `${pct}%`, backgroundColor: '#C4A484' }} />
                          </div>
                          <span className="w-12 text-right text-neutral-500">{pct}%</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Ruban photo UGC */}
                  <div className="mt-5 hidden md:flex gap-2 overflow-x-auto">
                    {trustReviews.slice(0, 8).map((r) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={r.id}
                        src={r.image || '/images/women-fashion.jpg'}
                        alt=""
                        className="h-14 w-14 rounded-lg object-cover border border-neutral-100"
                      />
                    ))}
                  </div>

                  {/* Points de rassurance */}
                  <ul className="mt-5 space-y-1.5 text-sm text-neutral-700">
                    <li>✓ Acheteurs vérifiés</li>
                    <li>✓ Retours gratuits 30 jours</li>
                    <li>✓ Expédié sous 24–48h</li>
                  </ul>

                  {/* CTA */}
                  <a
                    href="#product-showcase-anchor"
                    onClick={scrollToShowcase}
                    className="mt-6 inline-flex w-full items-center justify-center rounded-full px-6 py-3 font-semibold text-white shadow transition hover:opacity-90"
                    style={{ backgroundColor: '#C4A484' }}
                  >
                    Choisir des options
                  </a>
                </div>
              </aside>

              {/* RIGHT */}
              <div className="lg:col-span-8">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {trustReviews.map((r, idx) => (
                    <figure
                      key={r.id}
                      className={
                        'rounded-2xl overflow-hidden border border-neutral-100 bg-white ' +
                        (idx === 0 ? 'md:col-span-2' : '')
                      }
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={r.image || '/images/women-fashion.jpg'}
                        alt={r.author}
                        className="h-48 w-full object-cover"
                      />
                      <figcaption className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="text-sm font-medium text-neutral-900">{r.author}</div>
                          {r.verified && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700">
                              Acheteur vérifié
                            </span>
                          )}
                        </div>

                        <div className="mt-1">
                          <Stars value={Number(r.rating || 0)} size={12} gapClass="gap-[3px]" />
                        </div>

                        <details className="mt-2 group">
                          <summary className="list-none cursor-pointer text-xs text-neutral-600">
                            <span className="line-clamp-3 group-open:line-clamp-none">{r.text}</span>
                            <span className="underline mt-1 inline-block group-open:hidden">Lire la suite</span>
                            <span className="underline mt-1 hidden group-open:inline">Réduire</span>
                          </summary>
                        </details>
                      </figcaption>
                    </figure>
                  ))}
                </div>

                <div className="mt-8 flex justify-center lg:hidden">
                  <a
                    href="#product-showcase-anchor"
                    onClick={scrollToShowcase}
                    className="inline-flex items-center justify-center rounded-full px-7 py-3 font-semibold text-white shadow transition hover:opacity-90"
                    style={{ backgroundColor: '#C4A484' }}
                  >
                    Découvrir le produit
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <FaqSection />

        {/* NEWSLETTER + PAIEMENT */}
        <section className="reveal bg-white">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-10 sm:py-14">
            <div className="rounded-3xl border border-neutral-100 p-6 sm:p-8 bg-white">
              <h3 className="text-xl sm:text-2xl font-black text-center">Rejoignez l’univers Soléna</h3>
              <p className="text-center text-neutral-600 mt-2">Offres exclusives, conseils bien-être & nouveautés.</p>
              <form
                className="mt-5 mx-auto max-w-lg flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  alert('Merci !');
                }}
              >
                <input
                  type="email"
                  required
                  placeholder="E-mail"
                  className="flex-1 h-11 rounded-full border border-neutral-200 px-4 bg-white"
                />
                <button
                  type="submit"
                  className="h-11 px-5 rounded-full font-semibold text-white"
                  style={{ backgroundColor: BROWN }}
                >
                  →
                </button>
              </form>

              <div className="mt-8 flex justify-center">
                <PaymentMethodsSolena />
              </div>
            </div>
          </div>
        </section>
        <CartDrawerMount />
        <GlobalFooter />
      </div>
    </>
  );
}

export { default_colors } from './index';


