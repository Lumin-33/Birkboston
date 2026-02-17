// "use client";

// import React, { useEffect, useMemo, useState } from "react";
// import Link from "next/link";
// import { useRouter } from "next/navigation";
// import { AnimatePresence, motion } from "framer-motion";
// import { Menu, X, ShoppingCart, Home, User, Heart, Box, Info, Mail, Truck } from "lucide-react";
// import PromoBanner from "@/components/ui/PromoBanner";
// import { Button } from "@/components/ui/button";

// type IconComp = React.ComponentType<{ className?: string }>;
// interface NavigationLink { label: string; href: string; icon: IconComp; }

// interface NavigationBarProps {
//   logoUrl: string;
//   homeHref?: string;          // optionnel (si tu veux forcer)
//   cartItemCount?: number;
//   links: { label: string; href: string }[];
//   onCartClick?: () => void;
// }

// export default function NavigationBar({
//   logoUrl,
//   homeHref,
//   links,
//   cartItemCount,
//   onCartClick,
// }: NavigationBarProps) {
//   const router = useRouter();
//   const [open, setOpen] = useState(false);


//   // -------- Home SOLÉNA uniquement --------
//   const [resolvedHome, setResolvedHome] = useState<string>("/dashboard/solena/home");
//   useEffect(() => {
//     if (homeHref) {
//       setResolvedHome(homeHref);
//       return;
//     }
//     if (typeof window !== "undefined") {
//       const host = window.location.hostname.toLowerCase();
//       setResolvedHome(
//         host === "www.solena-paris.com"
//           ? "https://www.solena-paris.com/fr/home"
//           : "/dashboard/solena/home"
//       );
//     }
//   }, [homeHref]);

//   // -------- Garde-fou : ne jamais rester sur /fr/home en local/preview --------
//   useEffect(() => {
//     if (typeof window === "undefined") return;
//     const host = window.location.hostname.toLowerCase();
//     const isProd = host === "www.solena-paris.com";
//     if (!isProd && window.location.pathname === "/fr/home") {
//       router.replace("/dashboard/solena/home");
//     }
//   }, [router]);

//   // Bloque le scroll du fond quand le menu est ouvert
//   useEffect(() => {
//     if (typeof document === "undefined") return;
//     const el = document.documentElement;
//     const prev = el.style.overflow;
//     if (open) el.style.overflow = "hidden";
//     return () => { el.style.overflow = prev || ""; };
//   }, [open]);

//   // Utils
//   const normalizePath = (url: string) => {
//     try {
//       const u = new URL(url, typeof window !== "undefined" ? window.location.origin : "http://localhost");
//       let p = u.pathname + u.search + u.hash;
//       if (p !== "/" && p.endsWith("/")) p = p.slice(0, -1);
//       return p;
//     } catch {
//       let p = url;
//       if (p !== "/" && p.endsWith("/")) p = p.slice(0, -1);
//       return p;
//     }
//   };
//   const isExternal = (href: string) =>
//     /^https?:\/\//i.test(href) &&
//     typeof window !== "undefined" &&
//     !href.startsWith(window.location.origin);

//   // "#billing" -> "<home>#billing"
//   const resolveHref = (href: string) => {
//     if (!href || href === "#") return "#";
//     if (href.startsWith("#")) return `${resolvedHome}${href}`;
//     return href;
//   };

//   const navigateTo = async (href: string) => {
//     const target = resolveHref(href);
//     if (target === "#") return;

//     if (typeof window !== "undefined") {
//       const current = normalizePath(window.location.pathname + window.location.search + window.location.hash);
//       const next = normalizePath(target);
//       if (current === next) {
//         if (isExternal(target)) window.location.href = target;
//         else window.location.assign(target); // refresh franc
//         return;
//       }
//     }
//     if (isExternal(target)) window.location.href = target;
//     else router.push(target);
//   };

//   const handleLogoClick: React.MouseEventHandler<HTMLAnchorElement> = async (e) => {
//     e.preventDefault();
//     setOpen(false);
//     await navigateTo(resolvedHome);
//   };

//   const handleCartClick = () => {
//     onCartClick?.();
//     if (typeof window !== "undefined") {
//       window.dispatchEvent(new CustomEvent("cart:open"));
//       window.dispatchEvent(new CustomEvent("cart:toggle", { detail: true }));
//     }
//   };

//   // Liens (ancres résolues au clic)
//   const navLinks: NavigationLink[] = useMemo(
//     () => [
//       { label: "Accueil", href: resolvedHome, icon: Home },
//       { label: "Pour elle", href: "#", icon: Heart },
//       { label: "Pour lui", href: "#", icon: User },
//       { label: "Suivre ma commande", href: "#billing", icon: Box },
//       { label: "Suivi livraison", href: "#shipping", icon: Truck },
//       { label: "A propos", href: "#", icon: Info },
//       { label: "Contactez nous", href: "#", icon: Mail },
//     ],
//     [resolvedHome]
//   );

//   return (
//     <header className="fixed inset-x-0 top-0 z-[10000] bg-white shadow-md border-b">
//       <PromoBanner />

//       {/* Barre principale */}
//       <div className="w-full flex items-center justify-between p-2 md:px-10 relative md:px-20">
//         {/* Menu burger */}
//         <div>
//           <Button
//             variant="ghost"
//             size="icon"
//             onClick={() => setOpen(v => !v)}
//             aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
//           >
//             {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
//           </Button>
//         </div>

//         {/* Logo */}
//         {logoUrl && (
//           <Link
//             href={resolvedHome}
//             onClick={handleLogoClick}
//             aria-label="Aller à l’accueil"
//             scroll
//             className="absolute left-1/2 -translate-x-1/2"
//             prefetch={false}
//           >
//             <img src={logoUrl} alt="Logo" width={167} height={24} className="object-contain" />
//           </Link>
//         )}

//         {/* Panier */}
//         <div className="flex items-center gap-5 ml-auto">
//           <button className="relative" onClick={handleCartClick} aria-label="Ouvrir le panier">
//             <ShoppingCart className="w-6 h-6" />
//             {typeof cartItemCount === "number" && cartItemCount > 0 && (
//               <span className="absolute -top-2 -right-3 text-xs rounded-full px-2 py-0.5 bg-black text-white">
//                 {cartItemCount}
//               </span>
//             )}
//           </button>
//         </div>
//       </div>

//       {/* Menu burger */}
//       <AnimatePresence>
//         {open && (
//           <>
//             <motion.div
//               key="nav-backdrop"
//               initial={{ opacity: 0 }}
//               animate={{ opacity: 1 }}
//               exit={{ opacity: 0 }}
//               transition={{ duration: 0.2 }}
//               className="fixed inset-0 z-[10000] bg-white"
//               onClick={() => setOpen(false)}
//             />
//             <motion.nav
//               key="nav-panel"
//               initial={{ height: 0, opacity: 0 }}
//               animate={{ height: "auto", opacity: 1 }}
//               exit={{ height: 0, opacity: 0 }}
//               transition={{ duration: 0.25 }}
//               className="fixed inset-x-0 top-0 z-[10001] bg-white border-b overflow-hidden"
//             >
//               <div className="relative">
//                 <ul className="flex flex-col md:flex-row w-full h-[calc(100vh-0px)] md:h-fit gap-6 md:justify-center md:space-x-8 p-5">
//                   {navLinks.map((link) => (
//                     <li key={link.label} className="mb-3 md:mb-0 md:text-lg flex items-center gap-2">
//                       <link.icon className="w-5 h-5" />
//                       <a
//                         href={resolveHref(link.href)}
//                         onClick={async (e) => {
//                           e.preventDefault();
//                           setOpen(false);
//                           await navigateTo(link.href);
//                         }}
//                         className="hover:scale-105 hover:font-bold transition"
//                       >
//                         {link.label}
//                       </a>
//                     </li>
//                   ))}
//                 </ul>
//               </div>
//             </motion.nav>
//           </>
//         )}
//       </AnimatePresence>
//     </header>
//   );
// }

// components/ui/NavigationBar.tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, ShoppingCart } from 'lucide-react';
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

  // Clic logo : force la nav vers la vraie Home (même si on enlève juste un hash)
  const handleLogoClick: React.MouseEventHandler<HTMLAnchorElement> = async (e) => {
    setOpen(false);

    // Toujours gérer côté client
    if (typeof window === 'undefined') return;

    const currentPathWithQuery = window.location.pathname + window.location.search;
    const hasHash = !!window.location.hash;

    // Cas 1: on n'est pas déjà sur la Home → laisser Next gérer la nav
    if (currentPathWithQuery !== effectiveHomeHref) {
      // rien à faire, on laisse <Link> faire
      return;
    }

    // Cas 2: on est déjà sur /home (avec ou sans hash)
    e.preventDefault();

    // Enlève le hash + force un "refresh" App Router (évite les vues bloquées)
    await router.replace(effectiveHomeHref); // same path but strips hash
    router.refresh();

    // Et remonte en haut (au cas où Next ne scrolle pas)
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-white shadow-md border-b">
      <PromoBanner />
      <div className="relative w-full flex items-center justify-center px-4 py-3">
        <Button
          className="absolute left-4"
          variant="ghost"
          size="icon"
          onClick={() => setOpen(!open)}
          aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </Button>

        {logoUrl && (
          <Link
            href={effectiveHomeHref}
            onClick={handleLogoClick}
            aria-label="Aller à l’accueil"
            scroll
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoUrl}
              alt="Logo"
              width={167}
              height={24}
              className="mx-auto object-contain"
            />
          </Link>
        )}

        <button
          className="absolute right-4"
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

      <AnimatePresence>
        {open && (
          <nav className="container mx-auto bg-white border-t lg:border-none">
            <ul className="flex flex-col lg:flex-row lg:space-x-6 p-4 lg:p-0">
              {links.map(({ label, href, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 py-2 lg:py-0 text-gray-700 font-medium"
                  >
                    {Icon && <Icon className="w-5 h-5" />}
                    <span>{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </AnimatePresence>
    </header>
  );
}

