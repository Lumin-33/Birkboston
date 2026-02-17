"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Button } from "@/components/ui/button";
import {
  Home, ClipboardList, BarChart2, Settings, ChevronRight, X, LogOut, Store, Truck, Package, Link as LinkIcon, Shield, Plus
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { key: "dashboard", name: "Dashboard", href: "/dashboard", icon: Home, roles: ["admin"] },
  { key: "shops", name: "Boutiques", href: "/dashboard/shops", icon: Store, roles: ["admin"] },
  { key: "products", name: "Produits", href: "/dashboard/products", icon: Package, roles: ["admin", "collaborateur"] },
  { key: "stats", name: "Statistiques", href: "/dashboard/stats", icon: BarChart2, roles: ["admin"] },
  { key: "orders", name: "Commandes", href: "/dashboard/orders", icon: ClipboardList, roles: ["admin"] },
  { key: "suppliers", name: "Fournisseurs", href: "/dashboard/suppliers", icon: Truck, roles: ["admin"] },
  { key: "settings", name: "Paramètres", href: "/dashboard/settings", icon: Settings, roles: ["admin"] },
  { key: "access", name: "Accès", href: "/dashboard/settings/access", icon: Shield, roles: ["admin"] },
  { key: "plug", name: "Plug boutique", href: "/dashboard/shops/connect", icon: LinkIcon, roles: ["admin"] },
];

type SidebarProps = {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  role?: "admin" | "collaborateur";
  enabledTabs?: string[];
  className?: string;
};

// ---- Bouton animé GSAP “Nouvelle boutique” ----
function AddShopAnimatedButton() {
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (ref.current) {
      gsap.fromTo(
        ref.current,
        { opacity: 0, scale: 0.6, x: 40 },
        { opacity: 1, scale: 1, x: 0, duration: 0.65, delay: 0.13, ease: "back.out(1.6)" }
      );
    }
  }, []);

  return (
    <Link
      ref={ref}
      href="/dashboard/shops/create"
      className="flex items-center gap-2 bg-[#13C49B] text-white font-bold px-4 py-2 rounded-full shadow-xl hover:bg-[#119e84] transition-all mt-4 mx-3"
      style={{ minHeight: 42, justifyContent: "center" }}
    >
      <Plus className="w-5 h-5" />
      <span>Nouvelle boutique</span>
    </Link>
  );
}

// ---- Sidebar principal ----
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

  const canAccessTab = (tabKey: string, allowedRoles: string[]) => {
    if (role === "admin") return true;
    if (allowedRoles.includes(role)) return true;
    if (enabledTabs.includes(tabKey)) return true;
    return false;
  };

  return (
    <>
      {isMobile && isOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-20"
          onClick={() => setIsOpen(false)}
        />
      )}
      <aside
        ref={sidebarRef}
        className={cn(
          "sidebar bg-white border-r border-[#C3F1E3] flex flex-col fixed left-0 top-0 z-30 transition-all",
          isOpen ? "w-[220px]" : "w-[68px]",
          className
        )}
        style={{
          height: "100vh",
          minHeight: "100vh",
          maxHeight: "100vh",
          boxShadow: "0 0 48px 0 #13C49B11",
        }}
      >
        <div className="h-28 flex items-center px-4 border-b">
          <span className="font-extrabold text-[#13C49B] text-xl flex items-center gap-2 whitespace-nowrap">
            <img src="/images/logo-lumin.svg" className="w-24 h-24" alt="logo" />
            {isOpen}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? <X className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
          </Button>
        </div>
        <nav className="flex flex-col gap-1 py-4 overflow-y-auto flex-1">
          {NAV_ITEMS.map((item) => {
            const canAccess = canAccessTab(item.key, item.roles);
            return (
              <Link
                key={item.href}
                href={canAccess ? item.href : "#"}
                tabIndex={canAccess ? 0 : -1}
                className={cn(
                  "sidebar-link flex items-center gap-3 px-3 py-2 rounded-lg font-semibold hover:bg-[#BFF8E1] hover:text-[#14A08B] transition",
                  pathname === item.href && canAccess
                    ? "bg-[#E6FAF4] text-[#13C49B]"
                    : canAccess
                    ? "text-[#13C49B]"
                    : "text-gray-400 bg-gray-100 cursor-not-allowed opacity-50 pointer-events-none",
                  !isOpen ? "justify-center" : ""
                )}
                aria-disabled={!canAccess}
                onClick={e => {
                  if (!canAccess) e.preventDefault();
                  if (isMobile) setIsOpen(false);
                }}
              >
                <item.icon className="w-5 h-5" />
                {isOpen && <span>{item.name}</span>}
              </Link>
            );
          })}
        </nav>
        {/* Bouton animé “Nouvelle boutique” pour les admins */}
        {role === "admin" && isOpen && <AddShopAnimatedButton />}
      </aside>
    </>
  );
}
