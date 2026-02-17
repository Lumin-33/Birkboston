// components/templates/BirkBoston/ProductPage.tsx
'use client';

import { useEffect, useMemo, useRef, ReactNode } from 'react';
import gsap from 'gsap';
import { default_colors } from './index';
import NavigationBar from '@/components/ui/NavigationBar';
import TrustSection, { type TrustReview } from '@/components/home/TrustSection';
import VideoReels from '@/components/home/VideoReels';
import GlobalFooter from './layout/GlobalFooter';
import TermsShop from './section/GeneralShopCondition';



export default function BirkBostonTermsShopPage({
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


                <TermsShop />
                <div style={{ minHeight: "10vh" }} /> {/* Marge bas */}
            </main>

            <GlobalFooter />


        </div>
    );
}

export { default_colors } from './index';

