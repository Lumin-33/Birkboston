// components/templates/BirkBoston/ProductPage.tsx
'use client';

import { useEffect, useMemo, useRef, ReactNode, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import gsap from 'gsap';
import { default_colors } from './index';
import NavigationBar from '@/components/ui/NavigationBar';
import TrustSection, { type TrustReview } from '@/components/home/TrustSection';
import VideoReels from '@/components/home/VideoReels';
import GlobalFooter from './layout/GlobalFooter';
import Carousel from './section/CarouselProduct';
import ProductCard from './section/ProductCard';

export default function BirkBostonProductPage({
  themeConfig,
  shop,
  locale,
  children,
}: {
  themeConfig?: { colors?: { primary?: string; secondary?: string }; components?: string[]; template?: string };
  shop: {
    slug: string;
    name?: string;
    reviews?: any[];
    settings?: {
      navbar?: { logoUrl?: string; cartItemCount?: number; navLinks?: { label: string; href: string }[] };
      videoReels?: { cover?: string; src?: string; href?: string; title?: string }[];
    };
  };
  locale: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const colors = themeConfig?.colors ?? default_colors;
  const { logoUrl = '', cartItemCount = 0, navLinks = [] } = shop.settings?.navbar ?? {};

  // ► Slug courant (clé de remount)
  const params = useParams<{ slug?: string }>();
  const currentSlug = (params?.slug || '').toString().toLowerCase();

  // Helper: namespace FB pour ce template (multi-template ready)
  const getNamespace = (tpl?: string, shopSlug?: string) => {
    const t = (tpl || '').toLowerCase();
    const s = (shopSlug || '').toLowerCase();
    // mapping actuel "solena" -> "birkboston"
    if (t === 'freshmode' || t === 'birkboston' || s === 'freshmode') return 'solena-birkboston';
    // fallback générique (tu pourras compléter plus tard)
    return 'solena-birkboston';
  };

  // Helper: cookies FB
  const getCookie = (name: string) => {
    if (typeof document === 'undefined') return undefined;
    const m = document.cookie.split('; ').find((r) => r.startsWith(name + '='));
    return m ? decodeURIComponent(m.split('=').slice(1).join('=')) : undefined;
  };



  // Fade-in + scroll top à chaque changement de slug (remount via key)
  useEffect(() => {
    if (ref.current) gsap.fromTo(ref.current, { opacity: 0 }, { opacity: 1, duration: 0.4 });
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
  }, [currentSlug]);

  // 🔎 TRACKING: ViewContent (Pixel + CAPI)
  useEffect(() => {
    if (!currentSlug) return;

    const ns = getNamespace(themeConfig?.template, shop.slug);
    const eventId = `vc_${currentSlug}_${Date.now()}`;
    let sent = false;

    const send = (payload?: { name?: string; price?: number; category?: string; value?: number }) => {
      if (sent) return;
      sent = true;

      const currency = 'EUR';
      const value =
        typeof payload?.price === 'number' ? payload.price :
          typeof payload?.value === 'number' ? payload.value : undefined;

      const content_name = payload?.name || undefined;
      const content_category = payload?.category || undefined;

      // ► Pixel (si présent)
      try {
        if (typeof window !== 'undefined' && (window as any).fbq) {
          (window as any).fbq(
            'track',
            'ViewContent',
            {
              content_ids: [currentSlug],
              content_type: 'product',
              content_name,
              value,
              currency,
            },
            { eventID: eventId }
          );
        }
      } catch { /* no-op */ }

      // ► CAPI
      try {
        const fbp = getCookie('_fbp');
        const fbc = getCookie('_fbc');

        fetch('/api/fb-event', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            namespace: ns,
            shopSlug: shop.slug,
            templateSlug: themeConfig?.template,
            eventName: 'ViewContent',
            event_id: eventId,
            content_ids: [currentSlug],
            content_name,
            content_category,
            value,
            currency,
            event_source_url: typeof window !== 'undefined' ? window.location.href : undefined,
            fbp,
            fbc,
          }),
          keepalive: true,
        }).catch(() => { });
      } catch { /* no-op */ }
    };

    // 1) On attend un éventuel payload détaillé envoyé par l'enfant
    const onPayload = (e: any) => {
      // attendu: { name, price, category, value? }
      send(e?.detail || undefined);
    };
    window.addEventListener('product:payload', onPayload as EventListener);

    // 2) Fallback minimal si rien ne remonte rapidement
    const t = setTimeout(() => send(), 250);

    return () => {
      window.removeEventListener('product:payload', onPayload as EventListener);
      clearTimeout(t);
    };
  }, [currentSlug, shop.slug, themeConfig?.template]);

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

  useEffect(() => {
    const mine = document.getElementById('product-video-reels-new');
    if (!mine) return;
    const TARGET = 'la paire tendance de la saison';

    const sameTitleSections = Array.from(document.querySelectorAll('section')).filter((s) => {
      const h = s.querySelector('h1,h2,h3,h4');
      return h && (h.textContent || '').trim().toLowerCase() === TARGET;
    });
    if (sameTitleSections.length > 1) {
      const first = sameTitleSections[0];
      if (first !== mine) {
        first.style.display = 'none';
        first.setAttribute('data-hidden-by', 'product-video-reels-new');
        return;
      }
    }
    const videoSections = Array.from(document.querySelectorAll('section')).filter(
      (s) => s !== mine && s.querySelector('video')
    );
    if (videoSections.length > 0) {
      const first = videoSections[0];
      first.style.display = 'none';
      first.setAttribute('data-hidden-by', 'product-video-reels-new');
    }
  }, [currentSlug]);


  const [products, setProducts] = useState<any[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/products/by-shop/${shop.slug}?list=1&limit=12`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (mounted) setProducts(Array.isArray(data?.items) ? data.items : []);
      } catch {
        if (mounted) setProducts([]);
      }
    })();
    return () => { mounted = false; };
  }, [shop.slug]);

  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const router = useRouter();

  const selectProductAndScroll = (p: any, anchorId = 'product-showcase-anchor') => {
    const slug = p?.slug || p?.id;
    if (slug && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('p', String(slug));
      router.replace(`${url.pathname}?${url.searchParams.toString()}`, { scroll: false });
    }
    const el = document.getElementById(anchorId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };


  return (
    <div key={`pp-${currentSlug}`} ref={ref} className="min-h-screen bg-white">
      <NavigationBar
        logoUrl={logoUrl}
        homeHref={`/${locale}/${shop.slug}`}
        links={navLinks}
        cartItemCount={cartItemCount}
        onCartClick={() => { }}
      />

      <div className="max-w-7xl mx-auto w-full px-3 sm:px-4 lg:pt-32 lg:px-6">
        {children}
      </div>

      <section className="reveal max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-12 sm:py-16 bg-white">
        <h1 className=' text-2xl font-black text-start md:text-5xl '>Vous aimerez aussi</h1>
        <div className=' mt-10'>
          <Carousel
            id="carousel-urbain"
            items={products}
            renderItem={(p, i) => (
              <ProductCard
                key={p.slug || p.id || `p-${i}`}
                cta={false}
                index={i}
                product={p}
                colorPrimary={""}
                onSelect={selectProductAndScroll}
                onQuickView={setSelectedProduct}
              />
            )}
          />
        </div>
        {/*  */}
      </section>


      {reels.length > 0 && (
        <section id="product-video-reels-new" className="reveal bg-white">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-10 [&_button]:hidden [&_[role='button']]:hidden">
            <VideoReels
              className="bg-white rounded-2xl border border-neutral-100"
              title="La paire tendance de la saison"
              items={reels
                .map((r: any, i: number) => ({
                  id: String(r?.id ?? `reel-${i}`),
                  src: r?.src || r?.href || '',
                  poster: r?.cover,
                  mutedDefault: true,
                }))
                .filter((it) => !!it.src)}
            />
          </div>
        </section>
      )}

      <TrustSection
        className="mt-16 sm:mt-20"
        reviews={trustReviews}
        ratingLabel="Excellent 4,9"
        title="+ de 2 500 avis"
        imageClassName="min-h-[24rem] h-[24rem] sm:min-h-[26rem] sm:h-[26rem] md:min-h-[28rem] md:h-[28rem]"
      />

      <GlobalFooter />
    </div>
  );
}

export { default_colors } from './index';
