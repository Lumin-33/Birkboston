"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { cn } from "@/lib/utils";
import { usePageTitle } from "@/components/dashboard/page-title-provider";
import { usePathname, useRouter } from "next/navigation";
import { getDashboardAccess } from "@/lib/permissions/getDashboardAccess";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import { SessionContextProvider } from "@supabase/auth-helpers-react";
import type { Database } from "@/types/supabase.types";
import { Toaster } from "@/components/ui/toaster";
import { inter, montserrat } from "@/lib/fonts";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import DashboardBottomNav from "@/components/layout/DashboardBottomNav";

type RoleType = "admin" | "collaborateur";

const TAB_ROUTE_MAP: Array<{ path: string; tab: string }> = [
  { path: "/dashboard/settings/access", tab: "access" },
  { path: "/dashboard/settings", tab: "settings" },
  { path: "/dashboard/products", tab: "products" },
  { path: "/dashboard/events", tab: "events" },
  { path: "/dashboard/orders", tab: "orders" },
  { path: "/dashboard/stats", tab: "stats" },
  { path: "/dashboard/suppliers", tab: "suppliers" },
  { path: "/dashboard/videos", tab: "videos" },
  { path: "/dashboard/shops", tab: "shops" },
  { path: "/dashboard/leads", tab: "leads" },
  { path: "/dashboard/vercel-mapping", tab: "vercel-mapping" },
  { path: "/dashboard", tab: "dashboard" },
];

const ALL_TABS = [
  "dashboard",
  "shops",
  "events",
  "leads",
  "products",
  "stats",
  "orders",
  "suppliers",
  "videos",
  "settings",
  "access",
  "plug",
  "vercel-mapping",
];

const SIDEBAR_KEY = "dash.sidebarOpen";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const fontVars = `${inter.variable} ${montserrat.variable}`;
  const pageTitle = usePageTitle();

  // ✅ Toute la zone auth du dashboard (login, set-password, reset, etc.)
  const isAuthArea = pathname.startsWith("/dashboard/login");

  const { isAuthenticated, isLoading } = useAuth();

  const [enabledTabs, setEnabledTabs] = useState<string[]>([]);
  const [role, setRole] = useState<RoleType>("collaborateur");
  const [accessLoaded, setAccessLoaded] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    const raw = window.localStorage.getItem(SIDEBAR_KEY);
    return raw == null ? true : raw === "1";
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(SIDEBAR_KEY, sidebarOpen ? "1" : "0");
    }
  }, [sidebarOpen]);

  // ✅ Ne pas auto-fermer sidebar dans l’auth area
  useEffect(() => {
    if (!isAuthArea) setSidebarOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const supabase = createClientComponentClient<Database>();

  // ✅ Redirect si non authentifié (hors auth area)
  useEffect(() => {
    if (!isLoading && !isAuthenticated && !isAuthArea) {
      router.replace("/dashboard/login");
    }
  }, [isLoading, isAuthenticated, isAuthArea, router]);

  // ✅ Permissions: uniquement hors auth area
  useEffect(() => {
    let cancelled = false;

    if (isAuthArea) {
      setAccessLoaded(true);
      return;
    }

    if (!isAuthenticated) {
      setAccessLoaded(true);
      return;
    }

    (async () => {
      try {
        const access = await getDashboardAccess();
        if (cancelled) return;

        if (!access) {
          setRole("collaborateur");
          setEnabledTabs([]);
          setAccessLoaded(true);
          return;
        }

        const isAdminLike =
          access?.is_global_admin === true ||
          access?.role === "admin" ||
          access?.role === "super_admin";

        setRole(isAdminLike ? "admin" : "collaborateur");
        setEnabledTabs(isAdminLike ? ALL_TABS : Array.isArray(access.enabled_tabs) ? access.enabled_tabs : []);
        setAccessLoaded(true);
      } catch {
        if (!cancelled) {
          setRole("collaborateur");
          setEnabledTabs([]);
          setAccessLoaded(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pathname, isAuthenticated, isAuthArea]);

  // ✅ Guard URL (hors auth area)
  useEffect(() => {
    if (!accessLoaded) return;
    if (isAuthArea) return;
    if (!isAuthenticated) return;
    if (role === "admin") return;

    const matched = TAB_ROUTE_MAP.find((r) => pathname.startsWith(r.path));
    if (!matched) return;

    if (!enabledTabs.includes(matched.tab)) {
      router.replace("/dashboard");
    }
  }, [accessLoaded, pathname, enabledTabs, role, isAuthenticated, router, isAuthArea]);

  const handleToggleSidebar = useCallback(() => setSidebarOpen((p) => !p), []);

  if (isLoading || (isAuthenticated && !isAuthArea && !accessLoaded)) {
    return (
      <div className={cn(fontVars, "font-sans antialiased grid min-h-screen w-full place-items-center bg-[#f3fcf8]")}>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="h-3 w-3 animate-pulse rounded-full bg-emerald-500" />
          Chargement du tableau de bord…
        </div>
      </div>
    );
  }

  // ✅ Auth area: pas de sidebar/topbar
  if (isAuthArea) {
    return (
      <div className={cn(fontVars, "font-sans antialiased min-h-screen w-full bg-[#f3fcf8]")}>
        {children}
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <SessionContextProvider supabaseClient={supabase}>
      <div className={cn(fontVars, "font-sans antialiased min-h-screen w-full bg-[#f3fcf8]")}>
        <Topbar pageTitle={pageTitle} sidebarOpen={sidebarOpen} onToggleSidebar={handleToggleSidebar} />

        <div className="fixed left-0 top-16 z-40 hidden md:flex">
          <Sidebar
            isOpen={sidebarOpen}
            setIsOpen={setSidebarOpen}
            enabledTabs={enabledTabs}
            role={role}
            className="h-[calc(100vh-64px)]"
          />
        </div>

        <div className="md:hidden">
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetContent side="left" className="p-0 w-[88vw] sm:w-[380px]">
              <Sidebar
                isOpen={true}
                setIsOpen={setSidebarOpen}
                enabledTabs={enabledTabs}
                role={role}
                className="h-full"
              />
            </SheetContent>
          </Sheet>
        </div>

        <div
          className={cn(
            "flex min-h-screen flex-col transition-all duration-300",
            sidebarOpen ? "md:pl-[220px]" : "md:pl-[68px]",
            "pt-16"
          )}
        >
          <Toaster />
          <main className="flex-1 overflow-x-hidden bg-[#f3fcf8] p-4 md:p-8 min-h-[calc(100vh-64px-56px)] pb-20 md:pb-8">
            <div className="mx-auto max-w-7xl">{children}</div>
          </main>

          <footer className="hidden md:block bg-white/80 p-4 text-center text-sm text-muted-foreground shadow-inner border-t">
            <p>© 2025 LUMIN33. Tous droits réservés.</p>
          </footer>
        </div>

        <DashboardBottomNav enabledTabs={enabledTabs} />
      </div>
    </SessionContextProvider>
  );
}