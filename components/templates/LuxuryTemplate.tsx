"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import gsap from "gsap";

type Slide = {
  image: string;
  title?: string;
  subtitle?: string;
  objectPosition?: string;
  objectPositionMobile?: string;
};

export default function LuxuryTemplate({
  children,
  themeConfig,
  shop,
  hero,
}: {
  children: React.ReactNode;
  themeConfig: any;
  shop?: { slug?: string; name?: string; settings?: any };
  hero?: { title?: string; subtitle?: string; images?: string[]; image?: string };
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);

  // Récupérer les produits de la boutique
  useEffect(() => {
    if (!shop?.slug) return;
    
    let mounted = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/products/by-shop/${shop.slug}?list=1&limit=4&is_active=1`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (mounted) {
          setProducts(Array.isArray(data?.items) ? data.items : []);
        }
      } catch {
        if (mounted) setProducts([]);
      }
    })();
    return () => { mounted = false; };
  }, [shop?.slug]);

  // Normalisation des slides du carousel depuis hero prop, shop.settings ou themeConfig
  const slides: Slide[] = useMemo(() => {
    const heroData = hero || (shop?.settings as any)?.hero || themeConfig?.hero;
    const norm = (v: any) => (typeof v === "string" && v.trim().length > 0 ? v : "");

    // 1. Si hero.slides existe et est un tableau
    if (Array.isArray(heroData?.slides) && heroData.slides.length) {
      return heroData.slides.map((slide: any) => ({
        image: norm(slide?.image || slide?.url || slide?.src) || "/images/placeholder.jpg",
        title: norm(slide?.title),
        subtitle: norm(slide?.subtitle),
        objectPosition: norm(slide?.objectPosition) || "center",
        objectPositionMobile: norm(slide?.objectPositionMobile) || "center",
      }));
    }

    // 2. Si hero.images existe et est un tableau
    if (Array.isArray(heroData?.images) && heroData.images.length) {
      return heroData.images.map((img: any) => {
        if (typeof img === "string") {
          return {
            image: img,
            title: heroData?.title,
            subtitle: heroData?.subtitle,
            objectPosition: "center",
            objectPositionMobile: "center",
          };
        }
        return {
          image: norm(img?.image || img?.url || img?.src) || "/images/placeholder.jpg",
          title: norm(img?.title) || heroData?.title,
          subtitle: norm(img?.subtitle) || heroData?.subtitle,
          objectPosition: norm(img?.objectPosition) || "center",
          objectPositionMobile: norm(img?.objectPositionMobile) || "center",
        };
      });
    }

    // 3. Fallback sur une seule image
    const single = norm(heroData?.image);
    return single
      ? [
          {
            image: single,
            title: heroData?.title,
            subtitle: heroData?.subtitle,
            objectPosition: "center",
            objectPositionMobile: "center",
          },
        ]
      : [];
  }, [hero, shop?.settings, themeConfig?.hero]);

  const slidesToRender = slides.length ? slides : [{ image: "/images/placeholder.jpg" }];

  // Auto-rotation du carousel
  useEffect(() => {
    if (slidesToRender.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slidesToRender.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slidesToRender.length]);

  useEffect(() => {
    if (!containerRef.current) return;
    // GSAP animation on mount
    gsap.fromTo(
      containerRef.current,
      { opacity: 0, y: 64, filter: "blur(10px)" },
      { opacity: 1, y: 0, filter: "blur(0)", duration: 0.8, ease: "power3.out" }
    );
    gsap.utils.toArray<HTMLElement>(".lux-section").forEach((el, i) => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 24 },
        {
          opacity: 1,
          y: 0,
          delay: (themeConfig.components?.indexOf("lux-section") || 0) * 0.1 + i * 0.1,
          duration: 0.44,
          ease: "power2.out",
        }
      );
    });
  }, [themeConfig]);

  const colors = themeConfig.colors || default_colors;
  const components = themeConfig.components || default_components;

  // Récupérer les couleurs depuis themeConfig avec fallback sur default_colors
  const primaryColor = themeConfig?.primaryColor || colors.primary || default_colors.primary;
  const secondaryColor = themeConfig?.secondaryColor || colors.secondary || default_colors.secondary;
  const textColor = themeConfig?.textColor || colors.text || default_colors.text;
  const accentColor = themeConfig?.accentColor || colors.accent || default_colors.secondary;

  return (
    <div
      ref={containerRef}
      style={{
        background: `linear-gradient(135deg, ${primaryColor} 80%, ${secondaryColor} 100%)`,
        color: textColor,
        fontFamily: '"Playfair Display", Inter, serif',
      }}
      className="min-h-screen transition-all"
    >
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* HERO */}
        {components.includes("hero") && (
          <section className="mb-14 lux-section">
            <h1 className="text-5xl font-extrabold drop-shadow-lg tracking-wider mb-2">
              {themeConfig.titles?.hero || "Boutique Luxe"}
            </h1>
            <div className="text-lg font-light opacity-70 mb-2">
              {themeConfig.subtitles?.hero || "Univers chic, fond noir-or. Expérience inoubliable."}
            </div>
          </section>
        )}
        {/* CAROUSEL */}
        {components.includes("carousel") && slidesToRender.length > 0 && (
          <section className="mb-10 lux-section">
            <div className="relative rounded-2xl overflow-hidden border shadow-lg bg-black/20" style={{ borderColor: accentColor }}>
              {/* Slides */}
              <div className="relative w-full h-[300px] md:h-[400px]">
                {slidesToRender.map((slide, idx) => (
                  <div
                    key={idx}
                    className={`absolute inset-0 transition-opacity duration-1000 ${
                      idx === currentSlide ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    <img
                      src={slide.image}
                      alt={slide.title || `Slide ${idx + 1}`}
                      className="w-full h-full object-cover"
                      style={{
                        objectPosition: slide.objectPosition || "center",
                      }}
                    />
                    {/* Overlay avec titre et sous-titre */}
                    {(slide.title || slide.subtitle) && (
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent flex flex-col justify-end p-6 md:p-10">
                        {slide.title && (
                          <h2 className="text-2xl md:text-4xl font-bold text-white mb-2 drop-shadow-lg">
                            {slide.title}
                          </h2>
                        )}
                        {slide.subtitle && (
                          <p className="text-sm md:text-lg text-white/90 drop-shadow-md">
                            {slide.subtitle}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Navigation dots */}
              {slidesToRender.length > 1 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
                  {slidesToRender.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentSlide(idx)}
                      className={`w-2 h-2 rounded-full transition-all ${
                        idx === currentSlide
                          ? "w-8"
                          : "bg-white/50 hover:bg-white/80"
                      }`}
                      style={idx === currentSlide ? { backgroundColor: accentColor } : {}}
                      aria-label={`Aller à la slide ${idx + 1}`}
                    />
                  ))}
                </div>
              )}

              {/* Navigation arrows */}
              {slidesToRender.length > 1 && (
                <>
                  <button
                    onClick={() => setCurrentSlide((prev) => (prev - 1 + slidesToRender.length) % slidesToRender.length)}
                    className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-3 rounded-full transition-all z-10"
                    aria-label="Slide précédente"
                  >
                    ‹
                  </button>
                  <button
                    onClick={() => setCurrentSlide((prev) => (prev + 1) % slidesToRender.length)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-3 rounded-full transition-all z-10"
                    aria-label="Slide suivante"
                  >
                    ›
                  </button>
                </>
              )}
            </div>
          </section>
        )}
        {/* GRID */}
        {components.includes("grid") && (
          <section className="mb-10 lux-section">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {products.length > 0 ? (
                products.map((product, i) => (
                  <div
                    key={product.id || product.slug || `p-${i}`}
                    className="rounded-xl bg-[#1e1f22]/80 p-6 shadow flex flex-col items-center justify-center hover:bg-[#2a2b2f]/80 transition-colors cursor-pointer"
                  >
                    {product.image_url && (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-full h-32 object-cover rounded mb-3"
                      />
                    )}
                    <div className="text-sm font-semibold text-center line-clamp-2">
                      {product.name}
                    </div>
                    {product.price && (
                      <div className="text-xs mt-2" style={{ color: accentColor }}>
                        {Number(product.price).toFixed(2)}€
                      </div>
                    )}
                  </div>
                ))
              ) : (
                Array.from({ length: themeConfig.items?.grid || 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="rounded-xl bg-[#1e1f22]/80 p-6 shadow flex items-center justify-center"
                  >
                    {themeConfig.labels?.items?.[i] || `Produit ${i + 1}`}
                  </div>
                ))
              )}
            </div>
          </section>
        )}
        {/* TESTIMONIALS */}
        {components.includes("testimonials") && (
          <section className="mb-10 lux-section">
            <div className="rounded-lg border p-6 bg-[#fff4de0c] shadow" style={{ borderColor: accentColor }}>
              <div className="italic text-lg mb-2">
                {themeConfig.quotes?.[0] || "Service 5 étoiles, qualité irréprochable."}
              </div>
              <div className="text-xs text-right font-semibold" style={{ color: accentColor }}>
                — {themeConfig.authors?.[0] || "Cliente satisfaite"}
              </div>
            </div>
          </section>
        )}
        {/* FOOTER */}
        {components.includes("footer") && (
          <footer className="mt-16 pt-10 border-t text-sm opacity-80 text-center lux-section" style={{ borderColor: `${accentColor}66`, color: accentColor }}>
            &copy; {new Date().getFullYear()} {themeConfig.titles?.footer || "Boutique Luxe"}. Tous droits réservés.
          </footer>
        )}

        {/* Dynamic children slots */}
        {children}
      </div>
    </div>
  );
}

// Default exports for Template System
export const default_colors = {
  primary: '#232526',
  secondary: '#d4af37',
  text: '#ffffff',
};
export const default_components = ['hero', 'carousel', 'grid', 'testimonials', 'footer'];
