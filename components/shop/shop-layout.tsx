"use client";

import { useState } from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

interface ShopLayoutProps {
  shop: any;
  children: React.ReactNode;
}

export function ShopLayout({ shop, children }: ShopLayoutProps) {
  const { theme } = useTheme();
  const [template] = useState(shop.template || "default");
  const settings = shop.settings || {};
  const colors = settings.colors || {};
  const typography = settings.typography || {};

  const styles = {
    default: {
      wrapper: cn(
        "min-h-screen",
        colors.background ? `bg-[${colors.background}]` : "bg-background"
      ),
      header: "border-b",
      main: "container mx-auto px-4 py-8",
    },
    modern: {
      wrapper: cn(
        "min-h-screen",
        colors.background 
          ? `bg-gradient-to-b from-[${colors.background}] to-[${colors.accent}]/5`
          : "bg-gradient-to-b from-background to-accent/5"
      ),
      header: "backdrop-blur-sm border-b border-accent/10",
      main: "container mx-auto px-4 py-12",
    },
    minimal: {
      wrapper: cn(
        "min-h-screen",
        colors.background ? `bg-[${colors.background}]` : "bg-background"
      ),
      header: "border-b border-accent/20",
      main: "max-w-5xl mx-auto px-4 pt-30 pb-10",
    },
  };

  const currentStyles = styles[template as keyof typeof styles];

  return (
    <div 
      className={cn(currentStyles.wrapper)}
      style={{
        "--shop-font-family": typography.fontFamily || "inherit",
        "--shop-heading-font-family": typography.headingFontFamily || "inherit",
      } as React.CSSProperties}
    >
      <header className={cn(currentStyles.header, "fixed left-0 right-0 z-50")}>
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <h1 
            className="text-2xl font-bold"
            style={{
              color: colors.primary || "inherit",
              fontFamily: "var(--shop-heading-font-family)",
            }}
          >
            {shop.name}
          </h1>
        </div>
      </header>

      <main 
        className={currentStyles.main}
        style={{
          color: colors.text || "inherit",
          fontFamily: "var(--shop-font-family)",
        }}
      >
        {children}
      </main>
    </div>
  );
}