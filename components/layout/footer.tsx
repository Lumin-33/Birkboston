// components/layout/footer.tsx
'use client';

import { useMemo } from 'react';
import { Phone } from 'lucide-react';
import PaymentMethods from '../payment-methods';
import TrustpilotBadge from '../TrustpilotBadge';
import Image from 'next/image';
import { useShopConfig } from '@/hooks/use-shop-config';
import TrustSection, { type TrustReview } from '../home/TrustSection';

export default function Footer() {
  const { shop, config } = useShopConfig();

  // ---- Avis à afficher dans TrustSection (shop.reviews -> fallback)
  // (hook appelé à chaque render, avant tout return)
  const trustReviews: TrustReview[] = useMemo(() => {
    const src = (shop as any)?.reviews;
    if (Array.isArray(src) && src.length) {
      return src.map((r: any, i: number) => ({
        id: r.id ?? `rev-${i}`,
        author: r.author ?? r.name ?? 'Client',
        text: r.text ?? r.comment ?? '',
        rating: Number(r.rating ?? 5),
        verified: r.verified ?? true,
        image: r.image ?? r.photoUrl ?? '/images/women-fashion.jpg',
      }));
    }
    return [
      { id: 'r1', author: 'Catherine.S', verified: true, rating: 5, text: 'Authentiques, super bien emballées et livraison rapide. Qualité au rendez-vous, confort top !', image: '/avis/boston-suede1.jpeg' },
      { id: 'r2', author: 'Charlotte.D', verified: true, rating: 5, text: "Je n'arrivais pas à croire le rapport qualité/prix. Service client réactif. Très satisfaite !", image: '/avis/boston-suede2.jpeg' },
      { id: 'r3', author: 'jenny.L', verified: true, rating: 5, text: 'Commande sans souci, produit conforme et très confortable. Je recommande les yeux fermés !', image: '/avis/boston-suede3.jpeg' },
      { id: 'r4', author: 'Nadia.S', verified: true, rating: 4.7, text: 'Découverte via pub, aucune déception : emballage soigné, qualité impeccable. Merci !', image: '/avis/boston-suede4.jpeg' },
    ];
  }, [shop]);

  // ---- Masquer le footer pour Solena (slug/template/host)
  const hideForSolena = useMemo(() => {
    const slug = shop?.slug?.toLowerCase?.();
    const tpl = (config?.template ?? (shop as any)?.template ?? '')?.toLowerCase?.();
    const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
    return slug === 'freshmode' || tpl === 'freshmode' || host.includes('freshmode');
  }, [shop, config]);

  // return après tous les hooks => ordre stable
  if (hideForSolena) return null;

  return (
    <footer className="w-full text-sm bg-black text-white pt-12 px-4 pb-6">
      <div className="mx-auto container grid grid-cols-1 md:grid-cols-3 gap-12 px-4">
        {/* Colonne 1 : Brand + Paiements */}
        <div className="flex flex-col items-center">
          <div
            className="mb-4 rounded-2xl bg-white/90 shadow-lg px-6 py-3 flex items-center justify-center"
            style={{ minWidth: 200, minHeight: 56 }}
          >
            <Image src="/logo.png" alt="Freshmode" width={120} height={40} style={{ height: 'auto' }} priority />
          </div>

          <div className="font-bold mb-3 text-lg">Vos coups de coeur au meilleur prix.</div>
          <p className="mb-4 max-w-md text-white/70 text-center">Tout cela, c&apos;est grâce à vous !</p>

          <div className="flex flex-wrap gap-3 justify-center items-center mt-5 mb-2 border-t border-gray-100 pt-4">
            <span className="text-xs text-gray-500 mr-3">Paiement sécurisé </span>
            <PaymentMethods />
          </div>
        </div>

        {/* Colonne 2 : Liens essentiels */}
        <div>
          <div className="font-bold mb-4">Liens utiles</div>
          <ul className="space-y-2 text-white/90 text-base">
            <li><a href="/fr/faq" className="hover:underline">Foire aux questions</a></li>
            <li><a href="/fr/legal/terms" className="hover:underline">Conditions Générales de Vente</a></li>
            <li><a href="/fr/privacy-policy" className="hover:underline">Mentions légales</a></li>
          </ul>
        </div>

        {/* Colonne 3 : Contact + Support */}
        <div className="flex flex-col h-full justify-between">
          <div>
            <div className="font-bold mb-2">Nous contacter</div>
            <a href="mailto:contact@freshmode.fr" className="hover:underline block mb-6">contact@freshmode.fr</a>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-4 flex flex-col items-center gap-1 sm:flex-row sm:justify-between sm:gap-0 shadow-lg backdrop-blur-xl mt-2">
              <div className="flex items-center gap-2 text-white text-base font-semibold">
                <Phone className="w-5 h-5 text-white/80" /> Besoin d&apos;aide ?
              </div>
              <a href="tel:+33 1 89 71 51 92" className="mt-1 sm:mt-0 underline underline-offset-2 font-bold text-white hover:text-white/80 transition text-base">
                Appelez-nous au +33 1 89 71 51 92
              </a>
              <span className="block text-white/60 text-xs sm:ml-2">Support client 7j/7</span>
            </div>
          </div>

          <div className="mt-8 text-white/60 text-xs flex flex-col items-center">
            <span>
              © 2025 Bestshowroom&nbsp;
              <span className="font-medium text-white/40 tracking-widest mr-1">powered by</span>
              <span
                className="font-extrabold bg-gradient-to-r from-[#ffdc82] via-[#bfa046] to-[#fff2c4] bg-clip-text text-transparent uppercase tracking-wide animate-gold-fade"
                style={{ letterSpacing: '0.08em', textShadow: '0 1px 4px rgba(200,180,80,0.12)' }}
              >
                lumin33
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Trustpilot + avis (même DA que la homepage) */}
      <div className="w-full flex justify-center mt-10 mb-1">
        <div className="flex flex-col items-center gap-4 w-full max-w-7xl">
          <TrustpilotBadge reviews={[]} />
          <TrustSection
            className="mt-2"
            reviews={trustReviews}
            imageClassName="min-h-[24rem] h-[24rem] sm:min-h-[26rem] sm:h-[26rem] md:min-h-[28rem] md:h-[28rem]"
          />
        </div>
      </div>
    </footer>
  );
}
