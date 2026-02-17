"use client";

import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { cn } from "@/lib/utils";
import { usePageTitle } from "@/components/dashboard/page-title-provider";

interface DashboardLayoutProps {
  children: React.ReactNode;
  locale: string;
}

export default function DashboardLayout({ children, locale }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { isAuthenticated, isLoading } = useAuth();
  const pageTitle = usePageTitle(); // ✅ gardé ici

  if (isLoading || !isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      <div
        className={cn(
          "flex-1 flex flex-col transition-all duration-300",
          sidebarOpen ? "md:ml-64" : "md:ml-20"
        )}
      >
        <Topbar
          pageTitle={pageTitle}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        />
        <main className="flex-1 p-4 md:p-6 overflow-x-hidden">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
        <footer className="p-4 border-t text-center text-sm text-muted-foreground">
          <p>© 2025 LUMIN33. Tous droits réservés.</p>
        </footer>
      </div>
    </div>
  );
}
