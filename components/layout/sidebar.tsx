/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @next/next/no-img-element */
// components/layout/sidebar.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Home,
  ClipboardList,
  BarChart2,
  Settings,
  ChevronRight,
  X,
  Store,
  Truck,
  Package,
  Link as LinkIcon,
  Shield,
  Shuffle,
  Video,
  Ticket,
  Users,
  MapIcon,
  Zap,
  FacebookIcon
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = {
  key: string;
  name: string;
  href: string;
  icon: any;
  adminOnly?: boolean; // ✅ NEW
};

const NAV_ITEMS: NavItem[] = [
  { key: "dashboard", name: "Dashboard", href: "/dashboard", icon: Home, adminOnly: true },
  { key: "shops", name: "Boutiques", href: "/dashboard/shops", icon: Store, adminOnly: true },

  // ✅ Collaborateur ne doit JAMAIS voir events
  { key: "events", name: "Événements", href: "/dashboard/events", icon: Ticket, adminOnly: true },

  // ✅ Leads: affichable si l’accès "leads" est accordé (ou admin)
  { key: "leads", name: "Leads", href: "/dashboard/leads", icon: Users, adminOnly: false },

  // ✅ Tabs collaborateur possibles (si enabledTabs contient la clé)
  { key: "products", name: "Produits", href: "/dashboard/products", icon: Package, adminOnly: false },
  { key: "orders", name: "Commandes", href: "/dashboard/orders", icon: ClipboardList, adminOnly: false },
  { key: "videos", name: "Vidéos", href: "/dashboard/videos", icon: Video, adminOnly: false },
{ 
  key: "meta-ads", 
  name: "Annonces Meta", 
  href: "/dashboard/meta-ads", 
  icon: FacebookIcon, 
  adminOnly: true 
},
  
 { key: "stats", name: "Statistiques", href: "/dashboard/stats", icon: BarChart2, adminOnly: false },
 // ✅ Admin-only
  { key: "suppliers", name: "Fournisseurs", href: "/dashboard/suppliers", icon: Truck, adminOnly: true },
  { key: "settings", name: "Paramètres", href: "/dashboard/settings", icon: Settings, adminOnly: true },
  { key: "access", name: "Accès", href: "/dashboard/settings/access", icon: Shield, adminOnly: true },
  { key: "cross-sell", name: "Cross-sell", href: "/dashboard/cross-sell", icon: Shuffle, adminOnly: true },
  { key: "plug", name: "Plug boutique", href: "/dashboard/shops/connect", icon: LinkIcon, adminOnly: true },
  { key: "vercel", name: "Déploiements", href: "/dashboard/vercel", icon: ChevronRight, adminOnly: true },
  {key: "vercel-mapping", name: "Vercel Mapping", href: "/dashboard/vercel-mapping", icon: MapIcon, adminOnly: true},
];

type SidebarProps = {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  role?: "admin" | "collaborateur";
  enabledTabs?: string[];
  className?: string;
};

export function Sidebar({
  isOpen,
  setIsOpen,
  role = "collaborateur",
  enabledTabs = [],
  className = "",
}: SidebarProps) {
  const pathname = usePathname();
  const sidebarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sidebarRef.current) return;
    gsap.to(sidebarRef.current, {
      width: isOpen ? 220 : 68,
      duration: 0.3,
      ease: "power3.inOut",
    });
  }, [isOpen]);

  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 900);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const canAccessItem = (item: NavItem) => {
    // ✅ admin global => voit tout
    if (role === "admin") return true;

    // ✅ collaborateur => jamais les adminOnly (donc events caché quoi qu'il arrive)
    if (item.adminOnly) return false;

    // ✅ collaborateur => seulement si la tab est dans enabledTabs
    return enabledTabs.includes(item.key);
  };

  const handleToggle = () => {
    setIsOpen(!isOpen);
    if (window.navigator.vibrate) window.navigator.vibrate(8);
  };

  // ✅ On filtre la nav ici pour ne jamais afficher ce qui n’est pas autorisé
  const visibleItems = NAV_ITEMS.filter(canAccessItem);

  return (
    <>
      {isMobile && isOpen && (
        <div className="fixed inset-0 bg-black/40 z-20" onClick={() => setIsOpen(false)} />
      )}

      <aside
        ref={sidebarRef}
        className={cn(
          "sidebar bg-white border-r border-[#C3F1E3] flex flex-col fixed left-0 top-16 z-30 transition-all",
          isOpen ? "w-[220px]" : "w-[68px]",
          className
        )}
        style={{
          height: "calc(100vh - 64px)",
          minHeight: "calc(100vh - 64px)",
          maxHeight: "calc(100vh - 64px)",
          boxShadow: "0 0 48px 0 #13C49B11",
        }}
      >
        <div className="h-28 flex items-center px-4 border-b relative">
          <img src="/images/logo-lumin.svg" className="w-24 h-24" alt="logo" />
          {isOpen && (
            <motion.span
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25 }}
              className="ml-2 rounded-full border border-black/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest"
            >
              V2
            </motion.span>
          )}

          <Button
            variant="ghost"
            size="icon"
            aria-label={isOpen ? "Réduire le menu" : "Ouvrir le menu"}
            className={cn(
              "ml-auto transition-all shadow-none border border-transparent",
              "rounded-full bg-white/80 hover:bg-[#E6FAF4] hover:shadow-lg",
              "focus:outline-none focus:ring-2 focus:ring-[#13C49B] focus:ring-offset-2",
              "absolute right-2 top-1/2 -translate-y-1/2"
            )}
            onClick={handleToggle}
            tabIndex={0}
          >
            <motion.span
              initial={false}
              animate={{ rotate: isOpen ? 0 : 180, scale: isOpen ? 1 : 1.15 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="flex items-center justify-center"
            >
              {isOpen ? <X className="h-6 w-6" /> : <ChevronRight className="h-6 w-6" />}
            </motion.span>
          </Button>
        </div>

        <nav className="flex flex-col gap-1 py-4 overflow-y-auto flex-1">
          {visibleItems.map((item) => {
            const isActive = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "sidebar-link flex items-center gap-3 px-3 py-2 rounded-lg font-semibold hover:bg-[#BFF8E1] hover:text-[#14A08B] transition",
                  isActive ? "bg-[#E6FAF4] text-[#13C49B]" : "text-[#13C49B]",
                  !isOpen ? "justify-center" : ""
                )}
                onClick={() => {
                  if (isMobile) setIsOpen(false);
                }}
              >
                <item.icon className="w-5 h-5" />
                {isOpen && <span>{item.name}</span>}
              </Link>
            );
          })}

          {isOpen && role === "admin" && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.15, duration: 0.34, type: "spring" }}
              className="mt-4"
            >
              <Link
                href="/dashboard/shops/create"
                className="block px-3 py-2 rounded-lg bg-[#13C49B] text-white font-bold text-center hover:bg-[#159e7d] transition"
              >
                + Nouvelle boutique
              </Link>
            </motion.div>
          )}
        </nav>
      </aside>
    </>
  );
}
