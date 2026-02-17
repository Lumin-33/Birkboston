"use client";
import { useState, useRef } from "react";
import { ProductGrid } from "@/components/products/product-grid";
import gsap from "gsap";

export default function ShowAllProductsClient({ products, locale }: { products: any[]; locale: string }) {
  const [showAll, setShowAll] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  const handleClick = () => {
    setShowAll(true);
    requestAnimationFrame(() => {
      if (sectionRef.current) {
        gsap.fromTo(
          sectionRef.current,
          { opacity: 0, y: 40 },
          { opacity: 1, y: 0, duration: 1, ease: "power2.out" }
        );
        const offset = sectionRef.current.getBoundingClientRect().top + window.scrollY - 60;
        window.scrollTo({ top: offset, behavior: "smooth" });
      }
    });
  };

  return (
    <>
      {!showAll && (
        <div className="text-center mt-12">
          <button
            onClick={handleClick}
            className="inline-block border border-black px-6 py-2 text-sm font-medium tracking-wider hover:bg-black hover:text-white transition-all duration-300"
          >
            Voir plus ↓
          </button>
        </div>
      )}
      {showAll && (
        <div ref={sectionRef} className="pt-24">
          <h1 className="text-2xl font-semibold mb-8">Nos produits</h1>
          <ProductGrid products={products} locale={locale} />
        </div>
      )}
    </>
  );
}