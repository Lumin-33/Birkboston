'use client';

import React from 'react';
import NavigationBar from '@/components/ui/NavigationBar';
import GlobalFooter from '@/components/templates/BirkBoston/layout/GlobalFooter';
import ModernCheckout from '@/components/checkout/ModernCheckout';
import CartDrawerMount from '@/components/cart/CartDrawerMount';
import { Montserrat } from "next/font/google";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-montserrat",
});

export default function CheckoutClient({
  shop,
  locale,
}: {
  shop: any;
  locale: string;
}) {
  const { logoUrl = '', cartItemCount = 0, navLinks = [] } = shop?.settings?.navbar ?? {};

  return (
    <div className={`${montserrat.variable} font-sans`}>
      <NavigationBar
        logoUrl={logoUrl}
        homeHref={`/${locale}/freshmode/home`}
        links={navLinks}
        cartItemCount={cartItemCount}
        onCartClick={() => {
          // Cart accessible via CartDrawerMount
        }}
      />

      <div className="min-h-screen bg-gradient-to-b from-white to-gray-50">
        <div className="max-w-4xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold text-neutral-900 mb-2">
              Paiement sécurisé
            </h1>
            <p className="text-neutral-600">
              Complétez votre commande en toute sécurité
            </p>
          </div>

          <ModernCheckout
            locale={locale}
            shopId={shop?.id}
            shopDomain={shop?.slug}
            currency="EUR"
            className="mb-12"
          />
        </div>
      </div>

      <CartDrawerMount />
      <GlobalFooter />
    </div>
  );
}
