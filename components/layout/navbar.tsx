// components/layout/navbar.tsx
'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { Menu, X, ShoppingCart, Video as VideoIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCheckout } from '@/components/checkout/checkout-provider';
import PromoBanner from '@/components/home/PromoBanner';
import Image from 'next/image';
import { useShopConfig } from '@/hooks/use-shop-config';

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { cart } = useCheckout();
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const { shop, config } = useShopConfig();

  const hideBanner = useMemo(() => {
    const slug = shop?.slug?.toLowerCase?.();
    const tpl = (config?.template ?? (shop as any)?.template ?? '')?.toLowerCase?.();
    const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
    return slug === 'freshmode' || tpl === 'freshmode' || host.includes('freshmode');
  }, [shop, config]);

  const locale = useLocale();

  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-white/80 backdrop-blur border-b shadow-sm">
      {!hideBanner && <PromoBanner />}

      <div className="flex items-center justify-between px-4 py-4 md:px-6">
        {/* ───────────── Mobile Menu Button ───────────── */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </Button>
        </div>

        {/* ───────────── Logo ───────────── */}
        <Link href={`/${locale}`} className="text-lg font-bold">
          <Image src="/logo.png" alt="Freshmode" width={160} height={24} className="h-6" />
        </Link>

        {/* ───────────── Desktop Menu Links ───────────── */}
        <nav className="hidden md:flex items-center gap-6">
          <Link href={`/${locale}`} className="text-gray-700 hover:text-gray-900">Accueil</Link>
          <Link href={`/${locale}/pour-elle`} className="text-gray-700 hover:text-gray-900">Pour Elle</Link>
          <Link href={`/${locale}/pour-lui`} className="text-gray-700 hover:text-gray-900">Pour Lui</Link>
          <Link href={`/${locale}/videos`} className="flex items-center gap-1 text-[#bfa46f] hover:text-[#96824a] font-semibold">
            <VideoIcon className="w-5 h-5" /> Vidéos
          </Link>
          <Link href={`/${locale}/faq`} className="text-gray-700 hover:text-gray-900">FAQ</Link>
          <Link href={`/${locale}/contact`} className="text-gray-700 hover:text-gray-900">Contact</Link>
        </nav>

        {/* ───────────── Cart Button ───────────── */}
        <div className="flex items-center gap-4">
          <Link href={`/${locale}/cart`} className="relative">
            <Button variant="ghost" size="icon">
              <ShoppingCart className="w-6 h-6" />
              {cartCount > 0 && (
                <Badge className="absolute -top-1.5 -right-1.5 h-5 w-5 p-0 text-xs">{cartCount}</Badge>
              )}
            </Button>
          </Link>
        </div>
      </div>

      {/* ───────────── Mobile Nav ───────────── */}
      {menuOpen && (
        <div className="md:hidden bg-white border-t px-4 py-4 space-y-2">
          <Link href={`/${locale}`} className="block text-gray-700 hover:text-gray-900" onClick={() => setMenuOpen(false)}>
            Accueil
          </Link>
          <Link href={`/${locale}/pour-elle`} className="block text-gray-700 hover:text-gray-900" onClick={() => setMenuOpen(false)}>
            Pour Elle
          </Link>
          <Link href={`/${locale}/pour-lui`} className="block text-gray-700 hover:text-gray-900" onClick={() => setMenuOpen(false)}>
            Pour Lui
          </Link>
          <Link href={`/${locale}/videos`} className="flex items-center gap-1 text-[#bfa46f] hover:text-[#96824a] font-semibold" onClick={() => setMenuOpen(false)}>
            <VideoIcon className="w-5 h-5" /> Vidéos
          </Link>
          <Link href={`/${locale}/faq`} className="block text-gray-700 hover:text-gray-900" onClick={() => setMenuOpen(false)}>
            FAQ
          </Link>
          <Link href={`/${locale}/contact`} className="block text-gray-700 hover:text-gray-900" onClick={() => setMenuOpen(false)}>
            Contact
          </Link>
        </div>
      )}
    </header>
  );
}