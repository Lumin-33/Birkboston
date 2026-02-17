'use client';

import React from 'react';
import NavigationBar from '@/components/ui/NavigationBar';
import GlobalFooter from '@/components/templates/BirkBoston/layout/GlobalFooter';
import CartDrawerMount from '@/components/cart/CartDrawerMount';
import { CheckCircle, Package, Mail } from 'lucide-react';

export default function ThankYouClient({
  shop,
  locale,
  orderData,
}: {
  shop: any;
  locale: string;
  orderData?: any;
}) {
  const { logoUrl = '', cartItemCount = 0, navLinks = [] } = shop?.settings?.navbar ?? {};

  return (
    <>
      <NavigationBar
        logoUrl={logoUrl}
        homeHref={`/${locale}/freshmode/home`}
        links={navLinks}
        cartItemCount={cartItemCount}
      />

      <div className="min-h-screen bg-gradient-to-b from-white to-gray-50 py-12 px-4">
        <div className="max-w-2xl mx-auto text-center">
          {/* Success Icon */}
          <div className="mb-8 flex justify-center">
            <div className="rounded-full bg-green-100 p-4">
              <CheckCircle className="w-16 h-16 text-green-600" />
            </div>
          </div>

          {/* Title */}
          <h1 className="text-4xl font-bold text-neutral-900 mb-2">
            Commande confirmée !
          </h1>
          <p className="text-lg text-neutral-600 mb-8">
            Merci pour votre achat. Votre commande d'accessoires de mode a bien été reçue.
          </p>

          {/* Order Details */}
          {orderData?.order_id && (
            <div className="bg-white rounded-lg border border-neutral-200 p-6 mb-8">
              <div className="text-sm text-neutral-600 mb-2">Numéro de commande</div>
              <div className="text-2xl font-mono font-bold text-neutral-900 mb-4">
                {orderData.order_id}
              </div>
              {orderData.total_amount_eur && (
                <div className="text-sm text-neutral-700">
                  Total: <span className="font-semibold">{orderData.total_amount_eur}€</span>
                </div>
              )}
            </div>
          )}

          {/* Produits commandés */}
          {orderData?.products && Array.isArray(orderData.products) && orderData.products.length > 0 && (
            <div className="bg-white rounded-lg border border-neutral-200 p-6 mb-8">
              <h2 className="text-lg font-semibold text-neutral-900 mb-4">Récapitulatif de votre commande</h2>
              <div className="space-y-4">
                {orderData.products.map((product: any, idx: number) => (
                  <div key={idx} className="flex items-start gap-4 border-b border-neutral-100 pb-4 last:border-b-0">
                    {product.image_url && (
                      <img
                        src={product.image_url}
                        alt={product.name || 'Produit'}
                        className="w-16 h-16 object-cover rounded-md bg-neutral-100"
                      />
                    )}
                    <div className="flex-1 text-left">
                      <p className="font-semibold text-neutral-900">{product.name || 'Produit'}</p>
                      {product.size && <p className="text-sm text-neutral-600">Taille: {product.size}</p>}
                      <p className="text-sm text-neutral-600">Quantité: {product.qty || 1}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-neutral-900">
                        {product.price_cents ? `${(product.price_cents / 100).toFixed(2)}€` : '-'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Items */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <Mail className="w-6 h-6 text-blue-600 mx-auto mb-2" />
              <p className="text-sm text-blue-900">
                Vérifiez votre email pour la confirmation
              </p>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <Package className="w-6 h-6 text-blue-600 mx-auto mb-2" />
              <p className="text-sm text-blue-900">
                Vous recevrez un numéro de suivi
              </p>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="space-y-3">
            <a
              href={`/${locale}/freshmode/home`}
              className="inline-block w-full px-6 py-3 bg-neutral-900 text-white font-semibold rounded-lg hover:bg-neutral-800 transition"
            >
              Continuer vos achats
            </a>
            <a
              href={`/${locale}/freshmode/mes-commandes`}
              className="inline-block w-full px-6 py-3 border border-neutral-300 text-neutral-900 font-semibold rounded-lg hover:bg-neutral-50 transition"
            >
              Voir mes commandes
            </a>
          </div>
        </div>
      </div>

      <CartDrawerMount />
      <GlobalFooter />
    </>
  );
}
