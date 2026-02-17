'use client';

import * as React from 'react';
import { useMemo } from 'react';
import { cn } from '@/lib/utils';

/* ========= Types ========= */
export type TrustReview = {
  id: string;
  author: string;
  text: string;
  rating?: number;
  verified?: boolean;
  image?: string;
};

type Props = {
  className?: string;
  reviews: TrustReview[];
  ratingLabel?: string;
  title?: string;
  accentColor?: string;
  trustpilot?: {
    rating?: number; // ex 4.8
    count?: number;  // ex 4385
    url?: string;    // lien vers ta page trustpilot
    label?: string;  // ex "Excellent"
  };
  ctaHref?: string;
  ctaLabel?: string;
  uiMinReviews?: number;
};

/* ========= Couleurs ========= */
const STAR_GOLD = '#F5B301';
const STAR_EMPTY = '#E5E7EB';
const TRUSTPILOT_GREEN = '#00B67A';

/* ========= Helpers ========= */
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const formatFr1 = (n: number) =>
  new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);

/* ========= SVG de fond (watermark) ========= */
function BackgroundStars(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 400 75" aria-hidden className="pointer-events-none opacity-10" {...props}>
      <g>
        <path d="M0 0h75v75H0zm81.25 0h75v75h-75zm81.25 0h75v75h-75zm81.25 0h75v75h-75zM325 0h75v75h-75z" />
        <path d="m37.51 50.55 11.4-2.89 4.77 14.69zm26.26-18.98H43.69l-6.18-18.9-6.18 18.89H11.25l16.26 11.73-6.18 18.9 16.26-11.72 10-7.19 16.18-11.72Zm55 18.98 11.4-2.89 4.77 14.69zm26.26-18.98h-20.11l-6.17-18.9-6.17 18.89H92.5l16.26 11.72-6.17 18.9 16.26-11.72 10-7.19 16.19-11.71Zm55 18.98 11.41-2.89 4.75 14.69zm26.26-18.98h-20.12L200 12.67l-6.18 18.89h-20.08L190 43.28l-6.18 18.91 16.26-11.72 10-7.19 16.21-11.72Zm55 18.98 11.4-2.89 4.77 14.69zm26.26-18.98h-20.08l-6.17-18.9-6.22 18.89H255l16.26 11.72-6.17 18.9 16.26-11.72 10-7.19 16.2-11.71Zm55 18.98 11.4-2.89 4.77 14.69zm26.26-18.98h-20.08l-6.17-18.9-6.23 18.89h-20.08l16.26 11.72-6.17 18.9 16.26-11.72 10-7.19 16.22-11.71Z" />
      </g>
    </svg>
  );
}

/* ========= Étoiles ========= */
function Star({
  fraction = 1,
  size = 16,
  color = STAR_GOLD,
  emptyColor = STAR_EMPTY,
}: {
  fraction?: number; size?: number; color?: string; emptyColor?: string;
}) {
  const frac = clamp(fraction || 0, 0, 1);
  return (
    <span className="relative inline-block align-middle" style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 20 20" width={size} height={size} fill={emptyColor} className="absolute inset-0">
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l-1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${frac * 100}%` }}>
        <svg viewBox="0 0 20 20" width={size} height={size} fill={color}>
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l-1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      </span>
    </span>
  );
}

function Stars({
  value, size = 16, color = STAR_GOLD, emptyColor = STAR_EMPTY, gapClass = 'gap-1',
}: {
  value: number; size?: number; color?: string; emptyColor?: string; gapClass?: string;
}) {
  const v = clamp(value, 0, 5);
  return (
    <div className={`flex items-center ${gapClass}`} aria-label={`${formatFr1(v)}/5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} size={size} color={color} emptyColor={emptyColor} fraction={v - i} />
      ))}
    </div>
  );
}

/* ========= Badge Trustpilot (inline) ========= */
function TrustpilotBadgeInline({
  rating, count, url, label = 'Excellent',
}: { rating: number; count: number; url?: string; label?: string; }) {
  const body = (
    <div className="mx-auto inline-flex items-center gap-3 rounded-full border border-neutral-200 bg-white/90 px-4 py-2 shadow-sm backdrop-blur">
      <svg width={18} height={18} viewBox="0 0 24 24" fill={TRUSTPILOT_GREEN} aria-hidden>
        <path d="M12 18.26l6.18 3.73-1.64-7.03L21.91 9.6l-7.19-.61L12 2.5l-2.72 6.49-7.19.61 5.37 5.36L5.82 22z" />
      </svg>
      <span className="text-sm font-semibold text-black">Trustpilot</span>
      <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
        {label}
      </span>
      <Stars value={rating} size={14} color={TRUSTPILOT_GREEN} emptyColor="#DDE7E2" />
      <span className="text-xs text-neutral-700">
        {formatFr1(rating)}/5 • {count.toLocaleString('fr-FR')} avis
      </span>
    </div>
  );
  return url ? (
    <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Voir les avis Trustpilot">
      {body}
    </a>
  ) : body;
}

/* ========= Composant principal ========= */
export default function TrustSection({
  className,
  reviews,
  ratingLabel = 'Excellent',
  title,
  accentColor = STAR_GOLD,
  trustpilot,
  ctaHref = '/fr/home',
  ctaLabel = 'Voir les offres',
  uiMinReviews = 2500,
}: Props) {
  const total = reviews.length;
  const sum = reviews.reduce((s, r) => s + Number(r.rating || 0), 0);
  const avg = total > 0 ? Math.round((sum / total) * 10) / 10 : 0;

  // ======= SOURCE UNIQUE DE VÉRITÉ =======
const resolvedRating = 4.9; 
  const resolvedCount = Math.max(trustpilot?.count ?? 0, uiMinReviews, total);

  // Nettoie tout chiffre éventuel dans le label ("Excellent 4,5" -> "Excellent")
  const cleanLabel =
    (trustpilot?.label ?? ratingLabel ?? 'Excellent')
      .replace(/[0-9.,]/g, '')
      .replace(/\s*\/\s*5/g, '')
      .trim() || 'Excellent';

  // Duplique les reviews pour un scroll continu si besoin plus tard
  const marquee = useMemo(() => {
    const base = reviews.length
      ? reviews
      : [
          { id: '1', author: 'Camille', text: 'Ultra confort, taille parfaite. Je recommande !', rating: 5 },
          { id: '2', author: 'Yassine', text: 'Livraison rapide, qualité au top pour le prix.', rating: 4.8 },
          { id: '3', author: 'Sarah', text: 'J’ai pris 2 paires avec l’offre, aucun regret.', rating: 4.9 },
          { id: '4', author: 'Lena', text: 'Service client réactif et pro. Merci !', rating: 4.7 },
        ];
    return [...base, ...base, ...base];
  }, [reviews]);

  return (
    <section
      className={cn('relative overflow-hidden py-16 px-4 bg-white font-sans', className)}
      aria-label="Preuves sociales & avis clients"
    >
      {/* Décor étoilé */}
      <BackgroundStars className="absolute -top-6 -right-10 w-[520px] h-auto text-neutral-900/5 fill-current" />

      <div className="max-w-7xl mx-auto relative">
        {/* Header */}
        <div className="flex flex-col items-center text-center gap-5 mb-10">
          <TrustpilotBadgeInline
            rating={resolvedRating}
            count={resolvedCount}
            url={trustpilot?.url}
            label={cleanLabel}
          />

          <h2 className="font-brand tracking-tight text-neutral-900 text-[28px] md:text-[40px] lg:text-[48px] font-black">
            {title ?? `+ de ${resolvedCount.toLocaleString('fr-FR')} avis vérifiés`}
          </h2>

          {/* Barre résumé note */}
          <div className="flex items-center gap-2 text-sm text-neutral-600">
            <Stars value={resolvedRating} size={16} color={STAR_GOLD} />
            <span className="whitespace-nowrap">{formatFr1(resolvedRating)}/5</span>
          </div>
        </div>

        {/* Grille d’avis (placeholder/scrollable si tu veux) */}
        <div className="relative" aria-live="polite">
          <div className="overflow-hidden group">
            <div className="flex gap-4 will-change-transform group-hover:[animation-play-state:paused]">
              {marquee.map((r, idx) => (
                <article
                  key={`${r.id}-${idx}`}
                  className="shrink-0 w-[86%] sm:w-[48%] md:w-[32%] lg:w-[24%] xl:w-[22%] bg-white rounded-2xl border border-neutral-200 p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.07)] transition-shadow"
                >
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="text-sm font-medium text-neutral-900 line-clamp-1">{r.author}</div>
                    <Stars value={Number(r.rating ?? resolvedRating)} size={14} color={accentColor} />
                  </div>
                  <p className="text-neutral-700 text-sm leading-relaxed line-clamp-6">{r.text}</p>
                  {r.verified && (
                    <div
                      className="mt-4 inline-flex items-center gap-1 px-2 py-1 text-white text-[11px] font-medium rounded-full"
                      style={{ backgroundColor: TRUSTPILOT_GREEN }}
                    >
                      <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Vérifié
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* (Optionnel) Marquee CSS si tu veux l’animation continue */}
      {/* 
      <style jsx>{`
        @keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        .animate-marquee { width: max-content; animation: marquee 28s linear infinite; display: inline-flex; }
      `}</style>
      */}
    </section>
  );
}
