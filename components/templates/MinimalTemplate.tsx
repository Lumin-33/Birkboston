"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";

export const default_colors = {
  primary: '#ffffff',
  secondary: '#232526',
};

export const default_components = ['hero', 'grid', 'footer'];

export default function MinimalTemplate({
  children,
  themeConfig,
}: {
  children: React.ReactNode;
  themeConfig: any;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    gsap.fromTo(
      containerRef.current,
      { opacity: 0, scale: 0.94 },
      { opacity: 1, scale: 1, duration: 0.6, ease: "power2.out" }
    );
    gsap.utils.toArray<HTMLElement>(".min-section").forEach((el, i) => {
      gsap.fromTo(
        el,
        { opacity: 0, x: -12 },
        {
          opacity: 1,
          x: 0,
          delay: 0.22 + i * 0.09,
          duration: 0.37,
          ease: "power2.out",
        }
      );
    });
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        background: themeConfig.colors?.primary || default_colors.primary,
        color: themeConfig.colors?.secondary || default_colors.secondary,
        fontFamily: "Inter, Arial, sans-serif",
      }}
      className="min-h-screen transition-all"
    >
      <div className="max-w-5xl mx-auto px-5 py-10">
        {/* HERO */}
        {themeConfig.components?.includes("hero") && (
          <section className="mb-8 min-section">
            <h1 className="text-4xl font-bold mb-1 tracking-tight">
              Boutique Minimal
            </h1>
            <p className="text-base opacity-60">Design épuré, efficacité maximale.</p>
          </section>
        )}
        {/* GRID */}
        {themeConfig.components?.includes("grid") && (
          <section className="mb-8 min-section">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {Array.from({ length: 4 }, (_, i) => `Produit ${i + 1}`).map((p, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-gray-100 p-6 shadow flex items-center justify-center"
                >
                  {p}
                </div>
              ))}
            </div>
          </section>
        )}
        {/* FOOTER */}
        {themeConfig.components?.includes("footer") && (
          <footer className="mt-12 pt-8 border-t border-gray-200 text-xs text-gray-400 text-center min-section">
            &copy; {new Date().getFullYear()} Boutique Minimal. Tous droits réservés.
          </footer>
        )}

        {children}
      </div>
    </div>
  );
}
