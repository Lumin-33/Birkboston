'use client';

import React from 'react';
import NavigationBar from '@/components/ui/NavigationBar';
import GlobalFooter from '@/components/templates/BirkBoston/layout/GlobalFooter';
import CartPageClient from '@/components/cart/CartPageClient';
import CartDrawerMount from '@/components/cart/CartDrawerMount';

export default function CartClient({
  shop,
  locale,
}: {
  shop: any;
  locale: string;
}) {
  const { logoUrl = '', cartItemCount = 0, navLinks = [] } = shop?.settings?.navbar ?? {};

  return (
    <>
      <NavigationBar
        logoUrl={logoUrl}
        homeHref={`/${locale}/freshmode/home`}
        links={navLinks}
        cartItemCount={cartItemCount}
        onCartClick={() => {
          // Cart déjà ouvert via CartDrawerMount
        }}
      />

      <div className="min-h-screen bg-white">
        <CartPageClient
          locale={locale}
        />
      </div>

      <CartDrawerMount />
      <GlobalFooter />
    </>
  );
}
