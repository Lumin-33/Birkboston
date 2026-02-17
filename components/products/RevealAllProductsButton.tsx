

'use client';

import { useCallback } from 'react';
import gsap from 'gsap';

export default function RevealAllProductsButton() {
  const handleClick = useCallback(() => {
    const el = document.querySelector("#all-products-section");
    if (el instanceof HTMLElement) {
      el.classList.remove("hidden");
      gsap.fromTo(
        el,
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 1, ease: "power2.out" }
      );
      window.scrollTo({ top: el.offsetTop, behavior: "smooth" });
    }
  }, []);

  return (
    <div className="text-center mt-12">
      <button
        onClick={handleClick}
        className="inline-block border border-black px-6 py-2 text-sm font-medium tracking-wider hover:bg-black hover:text-white transition-all duration-300"
      >
        Voir tous les produits →
      </button>
    </div>
  );
}