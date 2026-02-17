'use client';

import { useRef } from 'react';
import NavigationBar from '@/components/ui/NavigationBar';
import type { Review } from '@/types/supabase.types';

type NavbarSettings = {
  logoUrl?: string;
  cartItemCount?: number;
  navLinks?: { label: string; href: string }[];
};

export default function GlobalHeader({
  shop,
  locale,
}: {
  shop?: {
    slug: string;
    name?: string;
    reviews?: Review[];
    settings?: {
      navbar?: NavbarSettings;
    } | null;
  };
  locale: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  const { logoUrl = '', cartItemCount = 0, navLinks = [] } = shop?.settings?.navbar ?? {};

  return (
    <div ref={rootRef} className="w-full fixed top-0 text-neutral-900 bg-white">
      {/* NAVIGATION BAR */}
      <NavigationBar
        logoUrl={logoUrl}
        homeHref={`/${locale}/home`}
        links={navLinks}
        cartItemCount={cartItemCount}
        onCartClick={() => { }}
      />

    </div>
  );
}
