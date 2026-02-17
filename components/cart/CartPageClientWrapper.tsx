"use client";
import CartPageClient from '@/components/cart/CartPageClient';
import LeadMagnetCombo from '@/components/lead/LeadMagnetEmail';

export default function CartPageClientWrapper({ locale }: { locale: string }) {
  return (
    <>
      <CartPageClient locale={locale} />
      <div className="w-full max-w-lg mx-auto">
        <LeadMagnetCombo className="mb-8" />
      </div>
    </>
  );
}
