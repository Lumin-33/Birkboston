'use client';

import React, { useEffect, useMemo, useState } from 'react';
import NavigationBar from '@/components/ui/NavigationBar';
import GlobalFooter from '@/components/templates/BirkBoston/layout/GlobalFooter';
import CartDrawerMount from '@/components/cart/CartDrawerMount';
import { Search, Download, Package, ExternalLink, ChevronRight, Clock } from 'lucide-react';
import Link from 'next/link';

export default function MyOrdersClient({
  shop,
  locale,
}: {
  shop: any;
  locale: string;
}) {
  const { logoUrl = '', cartItemCount = 0, navLinks = [] } = shop?.settings?.navbar ?? {};
  const [orderRef, setOrderRef] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orders, setOrders] = useState<any[]>([]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderRef.trim()) {
      setErrorMsg('Veuillez entrer une référence de commande');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/orders/search?ref=${encodeURIComponent(orderRef)}&locale=${locale}`);
      const data = await res.json();
      if (res.ok && data.orders) {
        setOrders(data.orders);
      } else {
        setErrorMsg(data.error || 'Commande non trouvée');
      }
    } catch (err) {
      setErrorMsg('Erreur lors de la recherche');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <NavigationBar
        logoUrl={logoUrl}
        homeHref={`/${locale}/freshmode/home`}
        links={navLinks}
        cartItemCount={cartItemCount}
      />

      <div className="min-h-screen bg-gradient-to-b from-white to-gray-50 py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-neutral-900 mb-2">Mes commandes</h1>
          <p className="text-neutral-600 mb-8">
            Recherchez et suivez vos commandes
          </p>

          {/* Search Bar */}
          <div className="bg-white rounded-lg border border-neutral-200 p-6 mb-8 shadow-sm">
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Entrez votre numéro de commande..."
                  value={orderRef}
                  onChange={(e) => setOrderRef(e.target.value)}
                  className="w-full px-4 py-3 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-400"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-neutral-900 text-white font-semibold rounded-lg hover:bg-neutral-800 disabled:opacity-50 transition flex items-center gap-2"
              >
                <Search className="w-4 h-4" />
                Rechercher
              </button>
            </form>
            {errorMsg && (
              <p className="mt-3 text-sm text-red-600">{errorMsg}</p>
            )}
          </div>

          {/* Orders List */}
          {orders.length > 0 ? (
            <div className="space-y-4">
              {orders.map((order, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-lg border border-neutral-200 p-6 hover:shadow-md transition"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-neutral-900 mb-1">
                        Commande {order.order_id}
                      </h3>
                      <p className="text-sm text-neutral-600">
                        {new Date(order.created_at || Date.now()).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-neutral-900">
                        {order.total_amount_eur}€
                      </p>
                      <span className="inline-block mt-1 px-3 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full">
                        {order.status || 'Traitée'}
                      </span>
                    </div>
                  </div>

                  {order.products && order.products.length > 0 && (
                    <div className="mb-4 pb-4 border-b border-neutral-200">
                      {order.products.map((p: any, pidx: number) => (
                        <div key={pidx} className="text-sm text-neutral-600 py-1">
                          {p.name} x{p.qty}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-3">
                    <Link
                      href={`/${locale}/freshmode/mes-commandes?ref=${order.order_id}`}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-neutral-300 text-neutral-900 font-medium rounded-lg hover:bg-neutral-50 transition"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Détails
                    </Link>
                    {order.invoice_url && (
                      <a
                        href={order.invoice_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-neutral-300 text-neutral-900 font-medium rounded-lg hover:bg-neutral-50 transition"
                      >
                        <Download className="w-4 h-4" />
                        Facture
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-neutral-200 p-12 text-center">
              <Package className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
              <p className="text-neutral-600">
                {loading ? 'Recherche en cours...' : 'Aucune commande trouvée'}
              </p>
            </div>
          )}

          {/* Help Section */}
          <div className="mt-12 bg-blue-50 rounded-lg border border-blue-200 p-6">
            <h3 className="font-semibold text-blue-900 mb-3">Besoin d'aide ?</h3>
            <ul className="space-y-2 text-sm text-blue-800">
              <li>• Votre numéro de commande se trouve dans votre email de confirmation</li>
              <li>• Les commandes sont généralement traitées sous 24h</li>
              <li>
                <Link href={`/${locale}/freshmode/faq`} className="underline hover:text-blue-900">
                  Consultez notre FAQ →
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <CartDrawerMount />
      <GlobalFooter />
    </>
  );
}
