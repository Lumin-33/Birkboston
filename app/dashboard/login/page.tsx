'use client';

import { useEffect, useRef } from "react";
import LoginForm from '@/components/auth/LoginForm';

export default function DashboardLoginPage() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Anim GSAP à l’entrée (fade & scale)
    import('gsap').then(({ default: gsap }) => {
      if (containerRef.current) {
        gsap.fromTo(
          containerRef.current,
          { opacity: 0, y: 60, scale: 0.98 },
          { opacity: 1, y: 0, scale: 1, duration: 0.9, ease: "power4.out" }
        );
      }
    });
  }, []);

  return (
    <div
      ref={containerRef}
      className="min-h-screen flex items-center justify-center bg-gradient-to-tr from-[#e0ffe7] via-[#e6f7f0] to-[#fff5ee]"
    >
      <div className="relative w-full max-w-lg p-0 flex flex-col items-center">
        <div className="absolute -top-16 left-1/2 -translate-x-1/2">
          <img src="/images/logo-lumin.svg" alt="Lumin33" className="w-20 h-20 rounded-full shadow-2xl border-4 border-white" />
        </div>
        <div className="w-full bg-white/95 rounded-2xl shadow-2xl border border-[#c2eedb] px-9 pt-20 pb-10 flex flex-col gap-6">
          <h1 className="text-3xl font-bold text-center text-[#008060] mb-2 tracking-tight">Connexion Admin</h1>
          <p className="text-center text-[#00c292] font-medium mb-2">Accédez au dashboard d’administration Lumin33</p>
          <LoginForm isAdmin />
          <div className="mt-4 text-xs text-gray-400 text-center">© {new Date().getFullYear()} Lumin33 • Tous droits réservés.</div>
        </div>
      </div>
    </div>
  );
}
