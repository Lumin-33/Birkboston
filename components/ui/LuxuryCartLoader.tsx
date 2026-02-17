// components/ui/LuxuryCartLoader.tsx
"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import Image from "next/image";

export default function LuxuryCartLoader() {
  const loaderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (loaderRef.current) {
      gsap.fromTo(
        loaderRef.current,
        { opacity: 0, scale: 0.85 },
        { opacity: 1, scale: 1, duration: 0.5, ease: "power2.out" }
      );
      gsap.to(loaderRef.current, {
        scale: 1.03,
        duration: 1.2,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
      });
    }
  }, []);

  return (
    <div
      ref={loaderRef}
      className="flex flex-col items-center justify-center min-h-[60vh] w-full bg-gradient-to-br from-[#fff7e3] via-[#f7ecd3] to-[#ece1c1] rounded-3xl shadow-2xl"
    >
      {/* Logo ou icône luxe */}
      <Image
        src="/logo.png"
        alt="Logo Freshmode"
        width={56}
        height={56}
        className="mb-6 drop-shadow-lg"
        priority
      />
      <div className="mb-4 text-lg font-bold text-[#bfa46f] tracking-wide">
        Chargement du panier
      </div>
      {/* Spinner luxe */}
      <div className="w-10 h-10 border-4 border-[#ecd48c] border-t-[#bfa46f] rounded-full animate-spin shadow-lg"></div>
    </div>
  );
}
