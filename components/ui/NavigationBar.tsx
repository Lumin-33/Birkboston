// components/ui/NavigationBar.tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, ShoppingCart, Home, Box, Mail, Info } from 'lucide-react';
import PromoBanner from '@/components/ui/PromoBanner';
import { Button } from '@/components/ui/button';

export interface NavigationLink {
  label: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export interface NavigationBarProps {
  logoUrl: string;
  /** Optionnel (ignoré en dashboard si non-home) */
  homeHref?: string;
  links: NavigationLink[];
  cartItemCount?: number;
  onCartClick?: () => void;
}

/* Import "safe" du hook panier (s’il existe) */
let safeUseCart: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  safeUseCart = require('@/hooks/use-cart').useCart;
} catch { }

export default function NavigationBar({
  logoUrl,
  homeHref,
  links,
  cartItemCount,
  onCartClick,
}: NavigationBarProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  // Compte live (hook)
  let liveCountFromHook: number | null = null;
  try {
    const api = safeUseCart?.();
    if (api) {
      if (Array.isArray(api.items)) liveCountFromHook = api.items.length;
      else if (Array.isArray(api.cart)) liveCountFromHook = api.cart.length;
      else liveCountFromHook = 0;
    }
  } catch {
    liveCountFromHook = null;
  }

  // Fallback localStorage + events
  const [fallbackCount, setFallbackCount] = useState<number>(0);
  useEffect(() => {
    const readLS = () => {
      try {
        const raw = localStorage.getItem('drawer_cart_lines_v1');
        const arr = raw ? JSON.parse(raw) : [];
        setFallbackCount(Array.isArray(arr) ? arr.length : 0);
      } catch {
        setFallbackCount(0);
      }
    };
    readLS();

    const update = () => readLS();
    const evs = ['cart:add', 'cart:add-item', 'cart:remove', 'cart:inc', 'cart:dec', 'cart:clear'] as const;
    evs.forEach((e) => window.addEventListener(e, update as EventListener));
    window.addEventListener('storage', update);
    return () => {
      evs.forEach((e) => window.removeEventListener(e, update as EventListener));
      window.removeEventListener('storage', update);
    };
  }, []);

  const count = Math.max(
    typeof cartItemCount === 'number' ? cartItemCount : 0,
    liveCountFromHook ?? 0,
    fallbackCount
  );

  const handleCartClick = () => {
    if (typeof onCartClick === 'function') {
      try { onCartClick(); } catch { }
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cart:open'));
      window.dispatchEvent(new CustomEvent('cart:toggle', { detail: true }));
    }
  };

  // Home cible : dashboard → /dashboard/{slug}/home, sinon → /fr/home
  const effectiveHomeHref = useMemo(() => {
    if (typeof window === 'undefined') return '/fr/home';
    const path = window.location.pathname.toLowerCase();
    const inDashboard = path.startsWith('/dashboard');

    if (inDashboard) {
      const m = path.match(/^\/dashboard\/([^/]+)/);
      const slugFromPath = m?.[1];

      const m2 = (homeHref || '').toLowerCase().match(/^\/dashboard\/([^/]+)/);
      const slugFromProp = m2?.[1];

      const slug = slugFromPath || slugFromProp || 'freshmode';
      return `/dashboard/${slug}/home`;
    }
    return '/fr/home';
  }, [homeHref]);

  /** Hard navigation ultra fiable + instant : strip hash + cache-busting */
  const hardNavigate = (rawUrl: string) => {
    try {
      const u = new URL(rawUrl, window.location.origin);
      u.hash = ''; // supprime un éventuel hash
      u.searchParams.set('_ts', String(Date.now())); // bust cache
      window.location.replace(u.toString()); // pas d'entrée d'historique
    } catch {
      window.location.href = rawUrl;
    }
  };

  // Clic logo : toujours hard reload de la Home (évite tout état collant)
  const handleLogoClick: React.MouseEventHandler<HTMLAnchorElement> = (e) => {
    e.preventDefault();
    setOpen(false);
    if (typeof window === 'undefined') return;
    hardNavigate(effectiveHomeHref);
  };

  // ICI C'EST POUR GERER LE SCROLL LOCK SUR MOBILE
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const isMobile = window.innerWidth < 768; // breakpoint Tailwind md
    if (!isMobile) return; // ne rien faire sur desktop
    const el = document.documentElement;
    const prev = el.style.overflow;
    if (open) el.style.overflow = 'hidden';
    return () => { el.style.overflow = prev || ''; };
  }, [open]);

  // -------- Home SOLÉNA uniquement --------
  const [resolvedHome, setResolvedHome] = useState<string>('/dashboard/solena/home');
  useEffect(() => {
    if (homeHref) {
      setResolvedHome(homeHref);
      return;
    }
    if (typeof window !== 'undefined') {
      const host = window.location.hostname.toLowerCase();
      setResolvedHome(
        host === 'www.freshmode.fr'
          ? 'https://www.freshmode.fr/fr/home'
          : '/[locale]/freshmode/home'
      );
    }
  }, [homeHref]);

  // -------- Garde-fou : ne jamais rester sur /fr/home en local/preview --------
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const host = window.location.hostname.toLowerCase();
    const isProd = host === 'www.freshmode.fr';
    if (!isProd && window.location.pathname === '/fr/home') {
      router.replace('/freshmode/home');
    }
  }, [router]);

  // Utils
  const normalizePath = (url: string) => {
    try {
      const u = new URL(url, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
      let p = u.pathname + u.search + u.hash;
      if (p !== '/' && p.endsWith('/')) p = p.slice(0, -1);
      return p;
    } catch {
      let p = url;
      if (p !== '/' && p.endsWith('/')) p = p.slice(0, -1);
      return p;
    }
  };
  const isExternal = (href: string) =>
    /^https?:\/\//i.test(href) &&
    typeof window !== 'undefined' &&
    !href.startsWith(window.location.origin);

  // "#billing" -> "<home>#billing"
  const resolveHref = (href: string) => {
    if (!href || href === '#') return '#';
    if (href.startsWith('#')) return `${resolvedHome}${href}`;
    return href;
  };

  // const navigateTo = async (href: string) => {
  //   const target = resolveHref(href);
  //   if (target === '#') return;

  //   if (typeof window !== 'undefined') {
  //     const current = normalizePath(window.location.pathname + window.location.search + window.location.hash);
  //     const next = normalizePath(target);
  //     if (current === next) {
  //       if (isExternal(target)) window.location.href = target;
  //       else window.location.assign(target); // refresh franc
  //       return;
  //     }
  //   }
  //   if (isExternal(target)) window.location.href = target;
  //   else router.push(target);
  // };

  const navigateTo = (path: string) => {
    if (typeof window !== "undefined") {
      // Nettoyer l'URL de base pour éviter // ou autres erreurs
      const base = resolvedHome.endsWith('/') ? resolvedHome.slice(0, -1) : resolvedHome;
      // Redirection native vers l'ancre sur la home
      window.location.href = `${base}#${path}`;
    }
  };

  // Liens (routes réelles)
  const navLinks: NavigationLink[] = [
    { label: 'Accueil', href: '', icon: Home },
    { label: 'Suivre ma commande', href: 'billing', icon: Box },
    { label: 'A propos', href: 'faq', icon: Info },
    { label: 'Contactez nous', href: 'contact', icon: Mail },
  ];

  // Helper pour construire le lien
  const getHref = (path: string) => {
    if (!path) return effectiveHomeHref;
    if (path.startsWith('http')) return path;
    // On suppose que effectiveHomeHref est du type /[locale]/[shop]/home ou https://.../home
    // On veut /[locale]/[shop]/[path]
    // Hack simple et robuste pour freshmode :
    const currentLocale = typeof window !== 'undefined' ? window.location.pathname.split('/')[1] || 'fr' : 'fr';
    return `/${currentLocale}/freshmode/${path}`;
  };

  return (
    <header className="fixed inset-x-0 top-0 left-0 z-[1000] bg-white shadow-md border-b">
      <PromoBanner />

      {/* Barre principale */}
      <div className="w-full flex items-center justify-between p-2 md:px-10 relative">
        {/* Bouton menu burger */}
        <div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setOpen(!open)}
            aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
          >
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </Button>
        </div>

        {/* Logo */}
        {logoUrl && (
          <Link
            href={effectiveHomeHref}
            prefetch={false}
            onClick={handleLogoClick}
            aria-label="Aller à l’accueil"
            className="absolute left-1/2 -translate-x-1/2"
          >
            <img src={logoUrl} alt="Logo" width={167} height={24} className="object-contain" />
          </Link>
        )}

        {/* Panier */}
        <div className="flex items-center gap-5 ml-auto">
          <button
            className="relative"
            onClick={handleCartClick}
            aria-label="Ouvrir le panier"
          >
            <ShoppingCart className="w-6 h-6" />
            <AnimatePresence>
              {count > 0 && (
                <motion.span
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="absolute -top-1 -right-1 bg-red-600 text-white text-[11px] leading-none font-semibold min-w-[1.1rem] h-5 px-1 rounded-full flex items-center justify-center"
                >
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>

      {/* Menu burger - mobile vertical / desktop horizontal */}
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-white border-t"
          >
            <ul className="fixed h-screen border-b md:h-fit w-full bg-white flex flex-col md:flex-row md:justify-center gap-5 p-5 md:gap-14">
              {navLinks.map((link) => (
                <li key={link.label} className="mb-3 md:mb-0 md:text-lg flex items-center gap-2">
                  {link.icon && <link.icon className="w-5 h-5" />}
                  <Link
                    href={getHref(link.href)}
                    onClick={() => setOpen(false)}
                    className="hover:scale-105 hover:font-bold cursor-pointer transition"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
