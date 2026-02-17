// components/layout/mobile-navbar.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Menu, X, ShoppingCart, Home, Heart, User,
  Video as VideoIcon, Package, Info, Mail
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { useCheckout } from "@/components/checkout/checkout-provider";
import PromoBanner from "@/components/home/PromoBanner";
import Image from "next/image";
import { useCurrentShop } from "@/components/providers/shop-provider";
import { usePathname } from "next/navigation";

/** Util: détecte si l’URL est externe (http/https) */
const isExternalUrl = (href: string) => /^https?:\/\//i.test(href);

/** Lien intelligent : <a> si URL externe, <Link> sinon */
function SmartLink(props: { href: string; className?: string; onClick?: () => void; children: React.ReactNode; ariaLabel?: string }) {
  const { href, className, onClick, children, ariaLabel } = props;
  if (isExternalUrl(href)) {
    return (
      <a
        href={href}
        className={className}
        onClick={onClick}
        aria-label={ariaLabel}
        rel="noopener noreferrer"
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={href} onClick={onClick} className={className} aria-label={ariaLabel}>
      {children}
    </Link>
  );
}

export function MobileNavbar() {
  const [open, setOpen] = useState(false);
  const { cart } = useCheckout();
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const shop = useCurrentShop();

  const pathname = usePathname() || "/";
  const parts = pathname.split("/").filter(Boolean);
  const urlLocale = parts[0] || "fr";
  const urlShop = parts[1] || "";

  // Détection domaine Solena côté client
  const [isSolenaDomain, setIsSolenaDomain] = useState(false);
  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsSolenaDomain(window.location.hostname.toLowerCase().includes("solena-paris.com"));
    }
  }, []);

  const slug = (shop?.slug || urlShop || "freshmode").toLowerCase();
  const isFreshmode = slug === "freshmode";
  const isSolena = slug === "solena" || isSolenaDomain;

  const locale = urlLocale;
  const basePath = `/${locale}/${slug}`;

  // Home – gère les cas Solena (local vs prod) et les autres shops
  const homeHref = useMemo(() => {
    if (isSolenaDomain) return "https://www.solena-paris.com/fr/home"; // prod Solena
    if (slug === "solena") return "/solena/home"; // local Solena
    return `${basePath}/home`; // autres shops
  }, [isSolenaDomain, slug, basePath]);

  const logoSrc = shop?.logo_url || "/logo.png";
  const logoAlt = shop?.name || "Boutique";

  const links = useMemo(
    () => [
      { label: "Accueil", href: homeHref, icon: Home },
      { label: "Pour Elle", href: `${basePath}/categories/femme`, icon: Heart },
      { label: "Pour Lui", href: `${basePath}/categories/homme`, icon: User },
      {
        label: "Nos Vidéos Exclusives",
        href: isFreshmode ? `/${locale}/videos` : `${basePath}/videos`,
        icon: VideoIcon,
      },
      {
        label: "Suivre ma commande",
        href: isFreshmode ? `/${locale}/billing` : `${basePath}/billing`,
        icon: Package,
      },
      {
        label: "FAQ",
        href: isFreshmode ? `/${locale}/faq` : `${basePath}/faq`,
        icon: Info,
      },
      {
        label: "Contactez-nous",
        href: isFreshmode ? `/${locale}/contact` : `${basePath}/contact`,
        icon: Mail,
      },
    ],
    [basePath, isFreshmode, locale, homeHref]
  );

  return (
    // Cache totalement ce header pour Solena (évite le double header du template)
    <header className={`${isSolena ? "hidden " : ""}fixed inset-x-0 top-0 z-50 bg-white shadow-md border-b`}>
      <PromoBanner />
      <div className="container mx-auto flex items-center justify-between px-4 md:px-8 py-4">
        <Button variant="ghost" size="icon" onClick={() => setOpen(!open)} aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}>
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </Button>

        <SmartLink
          href={homeHref}
          onClick={() => setOpen(false)}
          className="relative inline-block group"
          ariaLabel="Aller à l’accueil"
        >
          <Image
            src={logoSrc}
            alt={logoAlt}
            width={167}
            height={24}
            className="h-6 w-auto relative z-10"
            priority
          />
          <span className="absolute inset-0 pointer-events-none z-20">
            <span
              className="absolute top-0 left-[-60%] w-2/3 h-full
                         bg-gradient-to-r from-transparent via-white/60 to-transparent
                         opacity-0 group-hover:opacity-100 animate-glide-light
                         transition-opacity duration-300 rounded-full"
            />
          </span>
        </SmartLink>

        <Link href={`${basePath}/cart`} className="relative" aria-label="Aller au panier">
          <ShoppingCart className="w-6 h-6" />
          <AnimatePresence>
            {cartCount > 0 && (
              <motion.span
                key="badge"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute -top-2 -right-2 bg-red-600 text-white text-[10px]
                           font-semibold w-5 h-5 rounded-full flex items-center justify-center"
              >
                {cartCount}
              </motion.span>
            )}
          </AnimatePresence>
        </Link>
      </div>

      {open && (
        <nav className="bg-white border-t border-gray-200">
          {/* Mobile */}
          <ul className="lg:hidden flex flex-col gap-6 p-8">
            {links.map(({ label, href }) => (
              <li key={label}>
                <SmartLink
                  href={href}
                  onClick={() => setOpen(false)}
                  className="block text-lg font-bold"
                >
                  {label}
                </SmartLink>
              </li>
            ))}
          </ul>

          {/* Desktop */}
          <ul className="hidden lg:flex justify-center items-center gap-8 py-6">
            {links.map(({ label, href, icon: Icon }) => (
              <li key={label}>
                <SmartLink
                  href={href}
                  onClick={() => setOpen(false)}
                  className="flex flex-col items-center text-slate-600 hover:text-slate-800 transition font-bold text-sm"
                >
                  <Icon className="w-6 h-6 mb-1" />
                  {label}
                </SmartLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}