'use client';

import React from 'react';
import NavigationBar from '@/components/ui/NavigationBar';
import GlobalFooter from '@/components/templates/BirkBoston/layout/GlobalFooter';
import { CheckCircleIcon, ShoppingBagIcon } from '@heroicons/react/24/solid';

interface Product {
  id?: string;
  name?: string;
  title_snapshot?: string;
  image_url?: string;
  image_url_snapshot?: string;
  size?: string;
  color?: string;
  quantity?: number;
  qty?: number;
  price?: number;
  price_cents?: number;
  unit_price?: number;
}

interface BirkBostonThankYouProps {
  locale: string;
  orderId: string;
  customerName: string;
  customerEmail: string;
  orderDate: string;
  paidAmount: number;
  products: Product[];
  address?: string;
  city?: string;
  zip?: string;
  country?: string;
  shop?: any;
}

export default function BirkBostonThankYou({
  locale,
  orderId,
  customerName,
  customerEmail,
  orderDate,
  paidAmount,
  products,
  address,
  city,
  zip,
  country,
  shop,
}: BirkBostonThankYouProps) {
  const logoUrl = shop?.settings?.navbar?.logoUrl || '/logo-freshmode.svg';
  const navLinks = shop?.settings?.navbar?.navLinks || [];

  const formatPrice = (price: number | undefined) => {
    if (!price && price !== 0) return '—';
    // Si price_cents, diviser par 100
    if (typeof price === 'number' && price > 100) return `${(price / 100).toFixed(2)}€`;
    return `${price.toFixed(2)}€`;
  };

  const displayAddress = [address, zip, city, country].filter(Boolean).join(', ') || '—';

  return (
    <>
      <NavigationBar
        logoUrl={logoUrl}
        homeHref={`/${locale}/freshmode/home`}
        links={navLinks}
        cartItemCount={0}
        onCartClick={() => { }}
      />

      <div className="min-h-screen w-full bg-[#0a0a0a] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neutral-800 via-[#050505] to-[#000000] text-gray-100 py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          {/* En-tête de confirmation */}
          <div className="text-center mb-12 relative z-10">
            <div className="flex justify-center mb-6">
              <div className="relative">
                <div className="absolute inset-0 bg-purple-500/30 rounded-full blur-xl animate-pulse"></div>
                <CheckCircleIcon className="w-24 h-24 text-purple-500 relative z-10" />
              </div>
            </div>
            <h1 className="text-4xl md:text-5xl font-light tracking-tight text-white mb-4">Commande confirmée</h1>
            <p className="text-lg text-neutral-400 mb-2">Merci pour votre confiance, {customerName || 'Client'}.</p>
            <p className="text-sm text-neutral-500">Un e-mail de confirmation a été envoyé à <span className="text-neutral-300">{customerEmail}</span></p>
          </div>

          {/* Numéro de commande et date */}
          <div className="relative border border-white/10 bg-white/5 backdrop-blur-md rounded-xl p-8 mb-8 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <p className="text-xs font-medium text-neutral-500 uppercase tracking-widest mb-2">Commande</p>
                <p className="text-xl font-mono text-white tracking-wide">{orderId}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-neutral-500 uppercase tracking-widest mb-2">Date</p>
                <p className="text-lg text-neutral-200">{orderDate}</p>
              </div>
              <div className="md:text-right">
                <p className="text-xs font-medium text-neutral-500 uppercase tracking-widest mb-2">Total</p>
                <p className="text-2xl font-light text-purple-400">{formatPrice(paidAmount)}</p>
              </div>
            </div>
          </div>

          {/* Produits achetés */}
          <div className="mb-12">
            <h2 className="text-2xl font-light text-white mb-6 flex items-center gap-3">
              <ShoppingBagIcon className="w-6 h-6 text-purple-500" />
              Vos articles
            </h2>

            <div className="space-y-4">
              {products && products.length > 0 ? (
                products.map((product, idx) => {
                  const productName = product.name || product.title_snapshot || 'Article';
                  const productImage =
                    product.image_url || product.image_url_snapshot;
                  const quantity = product.quantity || product.qty || 1;
                  const itemPrice =
                    typeof product.price_cents === 'number'
                      ? product.price_cents / 100
                      : product.unit_price || product.price || 0;

                  return (
                    <div key={idx} className="group relative border border-white/5 bg-white/5 hover:bg-white/10 transition-colors rounded-xl overflow-hidden">
                      <div className="flex gap-5 p-5">
                        {/* Image */}
                        {productImage && (
                          <div className="flex-shrink-0 relative overflow-hidden rounded-md w-24 h-24 sm:w-32 sm:h-32 bg-black">
                            <img
                              src={productImage}
                              alt={productName}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </div>
                        )}

                        {/* Détails */}
                        <div className="flex-grow min-w-0 flex flex-col justify-center">
                          <h3 className="text-lg font-medium text-white mb-2 line-clamp-2">
                            {productName}
                          </h3>

                          <div className="space-y-1 text-sm text-neutral-400 mb-3">
                            {product.size && (
                              <p className="flex items-center gap-2">
                                <span className="w-1 h-1 rounded-full bg-neutral-600"></span>
                                {product.size}
                              </p>
                            )}
                            {product.color && (
                              <p className="flex items-center gap-2">
                                <span className="w-1 h-1 rounded-full bg-neutral-600"></span>
                                {product.color}
                              </p>
                            )}
                          </div>

                          <div className="flex items-end justify-between mt-auto">
                            <p className="text-sm text-neutral-500">Qté: {quantity}</p>
                            <p className="text-lg font-light text-white">
                              {formatPrice(itemPrice * quantity)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="border border-white/10 bg-white/5 rounded-xl p-8 text-center text-neutral-500">
                  Aucun article trouvé.
                </div>
              )}
            </div>
          </div>

          {/* Adresse de livraison */}
          {displayAddress && displayAddress !== '—' && (
            <div className="bg-black/20 border border-white/10 rounded-xl p-6 mb-8">
              <h3 className="text-lg font-light text-white mb-3">Livraison</h3>
              <p className="text-neutral-400 whitespace-pre-wrap leading-relaxed">{displayAddress}</p>
            </div>
          )}

          {/* Actions suivantes */}
          <div className="bg-purple-900/10 border border-purple-500/20 rounded-xl p-6 mb-12">
            <h3 className="text-lg font-light text-white mb-4">Prochaines étapes</h3>
            <ul className="space-y-3 text-neutral-300 text-sm">
              <li className="flex items-start gap-3">
                <CheckCircleIcon className="w-5 h-5 text-purple-500 shrink-0 mt-0.5" />
                <span>Confirmation envoyée par e-mail</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircleIcon className="w-5 h-5 text-purple-500 shrink-0 mt-0.5" />
                <span>Préparation de votre commande</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircleIcon className="w-5 h-5 text-purple-500 shrink-0 mt-0.5" />
                <span>Envoi du numéro de suivi</span>
              </li>
            </ul>
          </div>

          {/* Boutons d'action */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href={`/${locale}/freshmode/home`}
              className="px-8 py-4 bg-white text-black rounded-full font-medium hover:bg-neutral-200 transition-colors text-center shadow-lg shadow-white/5"
            >
              Continuer vos achats
            </a>
            <a
              href={`/${locale}/freshmode/mes-commandes`}
              className="px-8 py-4 bg-transparent border border-white/20 text-white rounded-full font-medium hover:bg-white/5 transition-colors text-center"
            >
              Voir mes commandes
            </a>
          </div>
        </div>
      </div>

      <GlobalFooter />
    </>
  );
}
