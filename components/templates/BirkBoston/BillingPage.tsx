// components/templates/BirkBoston/ProductPage.tsx
'use client';

import { useEffect, useMemo, useRef, ReactNode } from 'react';
import gsap from 'gsap';
import { default_colors } from './index';
import NavigationBar from '@/components/ui/NavigationBar';
import TrustSection, { type TrustReview } from '@/components/home/TrustSection';
import VideoReels from '@/components/home/VideoReels';
import GlobalFooter from './layout/GlobalFooter';



export default function BirkBostonProductPage({
    themeConfig,
    shop,
    locale,
    children,
}: {
    themeConfig?: {
        colors?: { primary?: string; secondary?: string };
        components?: string[];
        template?: string;
    };
    shop: {
        slug: string;
        name?: string;
        reviews?: any[];
        settings?: {
            navbar?: {
                logoUrl?: string;
                cartItemCount?: number;
                navLinks?: { label: string; href: string }[];
            };
            videoReels?: { cover?: string; src?: string; href?: string; title?: string }[];
        };
    };
    locale: string;
    children?: ReactNode;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const colors = themeConfig?.colors ?? default_colors;

    const { logoUrl = '', cartItemCount = 0, navLinks = [] } = shop.settings?.navbar ?? {};

    useEffect(() => {
        if (ref.current) gsap.fromTo(ref.current, { opacity: 0 }, { opacity: 1, duration: 0.6 });
    }, []);

    // Avis (mêmes fallbacks)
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

    // Reels
    const reels = Array.isArray(shop.settings?.videoReels)
        ? shop.settings.videoReels.slice(0, 4)
        : [];

    useEffect(() => {
        const mine = document.getElementById('product-video-reels-new');
        if (!mine) return;

        const TARGET = 'la paire tendance de la saison';
        const sameTitleSections = Array.from(document.querySelectorAll('section')).filter((s) => {
            const h = s.querySelector('h1,h2,h3,h4');
            return h && (h.textContent || '').trim().toLowerCase() === TARGET;
        });

        if (sameTitleSections.length > 1) {
            const first = sameTitleSections[0];
            if (first !== mine) {
                first.style.display = 'none';
                first.setAttribute('data-hidden-by', 'product-video-reels-new');
                return;
            }
        }

        const videoSections = Array.from(document.querySelectorAll('section')).filter(
            (s) => s !== mine && s.querySelector('video')
        );
        if (videoSections.length > 0) {
            const first = videoSections[0];
            first.style.display = 'none';
            first.setAttribute('data-hidden-by', 'product-video-reels-new');
        }
    }, []);

    return (
        <div
            ref={ref}
            className="min-h-screen bg-white"
        >
            <NavigationBar
                logoUrl={logoUrl}
                homeHref={`/${locale}/${shop.slug}`}
                links={navLinks}
                cartItemCount={cartItemCount}
                onCartClick={() => { }}
            />

            <main
                className="max-w-3xl mx-auto px-4 sm:px-8"
                style={{
                    paddingTop: "11vh", // Pour mobile/tablette
                    minHeight: "85vh", // Centrage vertical
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-start",
                }}
            >
                <div style={{ minHeight: "6vh" }} /> {/* Décalage haut */}

                <h1 className="text-3xl sm:text-4xl font-extrabold mb-10 mt-12 text-center text-black tracking-tight">
                    Conditions de facturation & Suivi de commande
                </h1>

                {/* Section facturation */}
                <section className="bg-white/90 rounded-3xl shadow-lg border border-[#f6e9d2] px-6 py-8 mb-10">
                    <h2 className="text-xl font-bold mb-4 text-[#232526]">
                        Facture & transparence
                    </h2>
                    <ul className="list-disc ml-6 text-lg space-y-2">
                        <li>
                            <b>Facture instantanée :</b> chaque commande génère automatiquement
                            une facture nominative envoyée à l’adresse e-mail renseignée lors de
                            l’achat.
                        </li>
                        <li>
                            <b>Prix :</b> tous les prix affichés sont en euros TTC (toutes taxes
                            comprises).
                        </li>
                        <li>
                            <b>Archivage :</b> vos factures sont également disponibles sur
                            simple demande à notre support.
                        </li>
                    </ul>
                </section>

                {/* Section modification factures */}
                <section className="bg-white/90 rounded-3xl shadow-lg border border-[#f6e9d2] px-6 py-8 mb-10">
                    <h2 className="text-xl font-bold mb-4 text-[#232526]">
                        Modifier ou récupérer une facture
                    </h2>
                    <p className="text-lg">
                        Vous pouvez demander un duplicata ou une correction de facture à tout
                        moment.
                        Notre support traite toutes les demandes sous 24h.
                    </p>
                    <div className="mt-4 flex justify-center">
                        <a
                            href="mailto:emailservices@freshmode.fr"
                            className="inline-block px-6 py-3 rounded-2xl bg-black text-white font-bold shadow hover:brightness-110 transition"
                        >
                            Contacter le support : emailservices@freshmode.fr
                        </a>
                    </div>
                </section>

                {/* Section suivi commande */}
                <section className="bg-white/85 rounded-3xl shadow border border-[#f6e9d2] px-6 py-8">
                    <h2 className="text-xl font-bold mb-4 text-[#232526]">
                        Suivi de votre commande
                    </h2>
                    <p className="text-lg">
                        À tout moment, vous pouvez suivre l’avancement de votre commande et
                        télécharger votre facture via le lien reçu par email après paiement.
                    </p>
                    <p className="text-base mt-2 text-zinc-700 font-semibold">
                        En cas de question ou de besoin urgent, notre équipe reste disponible
                        7j/7.
                    </p>
                </section>

                <div style={{ minHeight: "10vh" }} /> {/* Marge bas */}
            </main>

            <GlobalFooter />


        </div>
    );
}

export { default_colors } from './index';

