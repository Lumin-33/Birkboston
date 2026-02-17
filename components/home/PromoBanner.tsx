// components/home/PromoBanner.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function PromoBanner() {
  const [visible, setVisible] = useState(true);
  const bannerRef = useRef<HTMLDivElement>(null);

  // Cache le banner si domaine Solena
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isSolena = window.location.hostname.toLowerCase().includes('solena-paris.com');
      if (isSolena) {
        setVisible(false);
        return;
      }
    }
    if (bannerRef.current) {
      gsap.fromTo(
        bannerRef.current,
        { opacity: 0, y: -20 },
        { opacity: 1, y: 0, duration: 1.2, ease: 'power2.out' }
      );
    }
  }, []);

  if (!visible) return null;

  return (
    <div
      ref={bannerRef}
      className="w-full bg-black text-white text-sm font-medium text-center py-2 px-4 shadow-md z-50 relative"
    >
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
          <span className="font-extrabold text-[#e4c674] uppercase tracking-wider">
            DESTOCKAGE + FLASH EXPRESS
          </span>
          <span className="hidden sm:inline font-bold">|</span>
          <span className="font-semibold">
            Offres exclusives{' '}
            <span className="text-[#e4c674] font-bold">24h seulement</span> – Quantités limitées
          </span>
          <span className="hidden sm:inline font-bold">|</span>
          <span className="font-semibold text-green-400">💳 Paiement en 4x sans frais</span>
        </div>

        <Link
          href="/fr/videos"
          className="inline-flex items-center gap-1 bg-gradient-to-r from-[#ffe6a4] via-[#bfa046] to-[#e9d89c] text-black px-4 py-1 rounded-2xl font-extrabold tracking-wide whitespace-nowrap text-xs sm:text-sm hover:scale-105 hover:shadow-lg transition-transform"
        >
          <span>Vidéos Exclusives</span>
          <ArrowRight className="w-4 h-4" />
        </Link>

        <div className="w-full sm:w-auto mt-1 sm:mt-0 flex justify-center">
          <div
            className="bg-gradient-to-r from-[#ffe6a4] via-[#bfa046] to-[#e9d89c] text-black px-3 py-1 rounded-2xl font-extrabold tracking-wide whitespace-nowrap text-xs sm:text-sm"
            style={{ border: '2px solid #bfa046', boxShadow: '0 2px 10px 0 rgba(191, 160, 70, 0.18)' }}
          >
            <span className="mr-1">Nouveau client ?</span>
            <span className="ml-1">20 € offerts dès 200 € avec</span>
            <span className="ml-2 font-black tracking-widest">WELCOME20</span>
          </div>
        </div>
      </div>
    </div>
  );
}