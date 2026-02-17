"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

export default function EditorialTemplate({
  children,
  themeConfig,
  shop,
}: {
  children: React.ReactNode;
  themeConfig: any;
  shop?: { slug?: string; name?: string };
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [products, setProducts] = useState<any[]>([]);

  // Récupérer les produits de la boutique
  useEffect(() => {
    if (!shop?.slug) return;
    
    let mounted = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/products/by-shop/${shop.slug}?list=1&limit=6&is_active=1`,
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

  useEffect(() => {
    if (!containerRef.current) return;
    gsap.fromTo(
      containerRef.current,
      { opacity: 0, y: -40, filter: "blur(14px)" },
      { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.75, ease: "power3.out" }
    );
    gsap.utils.toArray<HTMLElement>(".ed-section").forEach((el, i) => {
      gsap.fromTo(
        el,
        { opacity: 0, x: 44 },
        {
          opacity: 1,
          x: 0,
          delay: 0.3 + i * 0.12,
          duration: 0.4,
          ease: "power2.out",
        }
      );
    });
  }, []);

  return (
    <div
      ref={containerRef}
      className="min-h-screen transition-all"
      style={{
        background: themeConfig.colors?.primary || "#f8f4ed",
        color: themeConfig.colors?.secondary || "#3b3126",
        fontFamily: "Georgia, Times, serif",
      }}
    >
      <div className="max-w-3xl mx-auto px-4 py-14">
        {/* HERO */}
        {themeConfig.components?.includes("hero") && (
          <section className="mb-12 ed-section">
            <h1 className="text-4xl sm:text-5xl font-extrabold italic mb-2">
              {themeConfig.texts?.heroTitle || "L’Editorial Chic"}
            </h1>
            <div className="text-base opacity-70 mb-2">
              {themeConfig.texts?.heroSubtitle ||
                "Le template storytelling & éditorial mode."}
            </div>
          </section>
        )}
        {/* PAGE BUILDER ou ARTICLES */}
        {themeConfig.components?.includes("articles") && (
          <section className="mb-10 ed-section">
            <div className="space-y-4">
              <div
                className="rounded-xl border p-4"
                style={{ borderColor: themeConfig.colors?.secondary || "#d4af37", background: themeConfig.colors?.accent || "#fffbe9" }}
              >
                <div className="font-serif font-bold text-lg">
                  {themeConfig.texts?.articleTitle ||
                    "Luxe & Style : l’art de la sélection"}
                </div>
                <div className="text-sm" style={{ color: themeConfig.colors?.secondary || "#a0895b" }}>
                  {themeConfig.texts?.articleQuote ||
                    "“Notre philosophie éditoriale, c’est le goût, la découverte et le raffinement.”"}
                </div>
              </div>
            </div>
          </section>
        )}        {/* GRILLE DE PRODUITS */}
        {themeConfig.components?.includes("grid") && (
          <section className="mb-10 ed-section">
            <h2 className="text-2xl font-serif font-bold mb-6">
              {themeConfig.texts?.productsTitle || "Notre Sélection"}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {products.length > 0 ? (
                products.map((product, i) => (
                  <div
                    key={product.id || product.slug || `p-${i}`}
                    className="rounded-lg border p-4 hover:shadow-lg transition-shadow"
                    style={{ borderColor: themeConfig.colors?.secondary + "33" || "#3b3126" + "33" }}
                  >
                    {product.image_url && (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-full h-40 object-cover rounded mb-3"
                      />
                    )}
                    <div className="font-serif font-semibold text-sm line-clamp-2">
                      {product.name}
                    </div>
                    {product.price && (
                      <div className="text-xs mt-2" style={{ color: themeConfig.colors?.secondary || "#3b3126" }}>
                        {Number(product.price).toFixed(2)}€
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-8 text-gray-500">
                  Aucun produit disponible
                </div>
              )}
            </div>
          </section>
        )}        {/* FOOTER */}
        {themeConfig.components?.includes("footer") && (
          <footer
            className="mt-14 pt-10 border-t text-xs text-center ed-section"
            style={{ borderColor: themeConfig.colors?.secondary + "4D" || "#d4af37" + "4D", color: themeConfig.colors?.secondary || "#d4af37" }}
          >
            &copy; {new Date().getFullYear()} {themeConfig.texts?.footerBrand || "Editorial Chic"}.{" "}
            {themeConfig.texts?.footerTag || "Powered by Lumin33."}
          </footer>
        )}
        {children}
      </div>
    </div>
  );
}

// Default exports for Template System
export const default_colors = {
  primary: '#f8f4ed',
  secondary: '#3b3126',
};
export const default_components = ['hero', 'articles', 'footer'];
