'use client';

import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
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
  showTitle?: boolean
  className?: string;
  reviews: TrustReview[];
  /** Texte au-dessus (fallback si pas de trustpilot) */
  ratingLabel?: string;
  /** Titre principal (ex: "+ de 2 500 avis") — si non fourni, il sera calculé */
  title?: string;
  /** Couleur d'accent pour les étoiles dans les cartes */
  accentColor?: string; // défaut or
  /** Données Trustpilot (si présentes, on affiche le badge) */
  trustpilot?: {
    rating?: number; // ex 4.8
    count?: number;  // ex 4385
    url?: string;    // lien vers ta page trustpilot
    label?: string;  // ex "Excellent"
  };
  /** Auto-play du carrousel */
  autoplayDelayMs?: number;
  transitionMs?: number;
  initialFade?: number;
  /** 🖼️ Classes Tailwind appliquées au conteneur image (permet d'augmenter la hauteur) */
  imageClassName?: string;
  /** Seuil "marketing" minimum pour le compteur visible */
  uiMinReviews?: number;
};

/* ========= Couleurs ========= */
const STAR_GOLD = '#F5B301';
const STAR_EMPTY = '#E5E7EB';
const TRUSTPILOT_GREEN = '#00B67A';

/* ========= Helpers ========= */
const formatFr1 = (n: number) =>
  new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/* ========= SVG décor de fond (à partir de ton SVG) ========= */
function TrustBackgroundTiles(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 400 75" aria-hidden className="fill-current" {...props}>
      <g>
        <path
          d="M0 0h75v75H0zm81.25 0h75v75h-75zm81.25 0h75v75h-75zm81.25 0h75v75h-75zM325 0h75v75h-75z"
          fill="currentColor"
        />
        <path
          d="m37.51 50.55 11.4-2.89 4.77 14.69zm26.26-18.98H43.69l-6.18-18.9-6.18 18.89H11.25l16.26 11.73-6.18 18.9 16.26-11.72 10-7.19 16.18-11.72Zm55 18.98 11.4-2.89 4.77 14.69zm26.26-18.98h-20.11l-6.17-18.9-6.17 18.89H92.5l16.26 11.72-6.17 18.9 16.26-11.72 10-7.19 16.19-11.71Zm55 18.98 11.41-2.89 4.75 14.69zm26.26-18.98h-20.12L200 12.67l-6.18 18.89h-20.08L190 43.28l-6.18 18.91 16.26-11.72 10-7.19 16.21-11.72Zm55 18.98 11.4-2.89 4.77 14.69zm26.26-18.98h-20.08l-6.17-18.9-6.22 18.89H255l16.26 11.72-6.17 18.9 16.26-11.72 10-7.19 16.2-11.71Zm55 18.98 11.4-2.89 4.77 14.69zm26.26-18.98h-20.08l-6.17-18.9-6.23 18.89h-20.08l16.26 11.72-6.17 18.9 16.26-11.72 10-7.19 16.22-11.71Z"
          fill="currentColor"
        />
      </g>
    </svg>
  );
}

/* ========= Étoiles fractionnelles ========= */
function Star({
  fraction = 1,
  size = 16,
  color = STAR_GOLD,
  emptyColor = STAR_EMPTY,
}: {
  fraction?: number; // 0..1
  size?: number;
  color?: string;
  emptyColor?: string;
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
  value,
  size = 16,
  color = STAR_GOLD,
  emptyColor = STAR_EMPTY,
  gapClass = 'gap-1',
}: {
  value: number;
  size?: number;
  color?: string;
  emptyColor?: string;
  gapClass?: string;
}) {
  const v = clamp(value, 0, 5);
  return (
    <div className={`flex items-center ${gapClass}`} aria-label={`${v}/5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} size={size} color={color} emptyColor={emptyColor} fraction={v - i} />
      ))}
    </div>
  );
}

/* ========= Trustpilot badge — version PREMIUM ========= */
function TrustpilotBadgePremium({
  rating,
  count,
  url,
  label = 'Excellent',
}: {
  rating: number;
  count: number;
  url?: string;
  label?: string;
}) {
  const note = clamp(Number(rating || 0), 0, 5);
  const body = (
    <div
      className={cn(
        'relative rounded-2xl p-[1px] bg-gradient-to-r from-emerald-400/40 via-emerald-500/40 to-emerald-400/40'
      )}
    >
      <div className="rounded-2xl bg-white/85 backdrop-blur-xl px-4 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          {/* Logo étoile */}
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 ring-1 ring-emerald-200/60">
            <svg width={18} height={18} viewBox="0 0 24 24" fill={TRUSTPILOT_GREEN} aria-hidden>
              <path d="M12 18.26l6.18 3.73-1.64-7.03L21.91 9.6l-7.19-.61L12 2.5l-2.72 6.49-7.19.61 5.37 5.36L5.82 22z" />
            </svg>
          </div>

          {/* Texte + étoiles */}
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-neutral-900">Trustpilot</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                {label}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Stars value={note} size={14} color={TRUSTPILOT_GREEN} emptyColor="#DDE7E2" />
              <span className="text-xs text-neutral-600">
                {note.toFixed(1)}/5 • {count.toLocaleString('fr-FR')} avis vérifiés
              </span>
            </div>
          </div>

          {/* Note visible à droite */}
          <div className="ml-auto flex items-baseline gap-1 whitespace-nowrap">
            <span className="text-lg font-extrabold leading-none text-neutral-900">
              {formatFr1(note)}
            </span>
            <span className="text-xs text-neutral-500">/ 5</span>
          </div>
        </div>
      </div>

      {/* Lueur douce */}
      <div className="pointer-events-none absolute -inset-px rounded-2xl opacity-40 blur-md bg-emerald-300/20" />
    </div>
  );

  return url ? (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block transition hover:scale-[1.01] hover:brightness-[1.02]"
      aria-label="Voir nos avis Trustpilot (nouvel onglet)"
    >
      {body}
    </a>
  ) : (
    body
  );
}

/* ========= Composant principal ========= */
export default function TrustSection({
  showTitle = true,
  className,
  reviews,
  ratingLabel = 'Excellent',
  title,
  accentColor = STAR_GOLD,
  trustpilot,
  autoplayDelayMs = 7000,
  transitionMs = 1100,
  initialFade = 0.9,
  imageClassName = 'min-h-[24rem] h-[24rem] sm:min-h-[26rem] sm:h-[26rem] md:min-h-[28rem] md:h-[28rem]',
  uiMinReviews = 2500,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  
  // État pour le contrôle manuel
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoplay, setIsAutoplay] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  
  // Refs pour le drag
  const dragStartX = useRef(0);
  const dragStartY = useRef(0);
  const lastTranslateX = useRef(0);

  const doubled = useMemo(() => [...reviews, ...reviews], [reviews]);

  // Fonction pour obtenir le nombre de cartes par vue
  const getCardsPerView = useCallback(() => {
    if (typeof window === 'undefined') return 4;
    return window.innerWidth >= 1024 ? 4 : window.innerWidth >= 768 ? 3 : 1.1;
  }, []);

  // Fonction pour aller à un index spécifique
  const goToIndex = useCallback((index: number, animated = true) => {
    if (!trackRef.current || reviews.length === 0) return;
    
    const stepPct = 100 / getCardsPerView();
    const targetX = -index * stepPct;
    
    if (animated) {
      gsap.to(trackRef.current, {
        xPercent: targetX,
        duration: transitionMs / 1000,
        ease: 'power2.out',
      });
    } else {
      gsap.set(trackRef.current, { xPercent: targetX });
    }
    
    lastTranslateX.current = targetX;
    setCurrentIndex(index);
  }, [reviews.length, transitionMs, getCardsPerView]);

  // Fonction pour aller à la slide suivante
  const nextSlide = useCallback(() => {
    const nextIndex = (currentIndex + 1) % reviews.length;
    goToIndex(nextIndex);
  }, [currentIndex, reviews.length, goToIndex]);

  // Fonction pour aller à la slide précédente
  const prevSlide = useCallback(() => {
    const prevIndex = currentIndex === 0 ? reviews.length - 1 : currentIndex - 1;
    goToIndex(prevIndex);
  }, [currentIndex, reviews.length, goToIndex]);

  /* ---- Gestion du drag/swipe ---- */
  const handleDragStart = useCallback((clientX: number, clientY: number) => {
    if (!trackRef.current) return;
    
    setIsDragging(true);
    setIsAutoplay(false);
    dragStartX.current = clientX;
    dragStartY.current = clientY;
    
    // Arrêter toute animation en cours
    gsap.killTweensOf(trackRef.current);
  }, []);

  const handleDragMove = useCallback((clientX: number, clientY: number) => {
    if (!isDragging || !trackRef.current) return;
    
    const deltaX = clientX - dragStartX.current;
    const deltaY = clientY - dragStartY.current;
    
    // Empêcher le scroll vertical si le drag est plus horizontal
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      const containerWidth = trackRef.current.offsetWidth;
      const dragPercent = (deltaX / containerWidth) * 100;
      const newX = lastTranslateX.current + dragPercent;
      
      gsap.set(trackRef.current, { xPercent: newX });
    }
  }, [isDragging]);

  const handleDragEnd = useCallback((clientX: number) => {
    if (!isDragging || !trackRef.current) return;
    
    setIsDragging(false);
    
    const deltaX = clientX - dragStartX.current;
    const threshold = 50; // Seuil minimum pour déclencher un changement
    
    if (Math.abs(deltaX) > threshold) {
      if (deltaX > 0) {
        // Drag vers la droite = slide précédente
        prevSlide();
      } else {
        // Drag vers la gauche = slide suivante  
        nextSlide();
      }
    } else {
      // Retour à la position actuelle
      goToIndex(currentIndex);
    }
    
    // Reprendre l'autoplay après 3 secondes
    setTimeout(() => setIsAutoplay(true), 3000);
  }, [isDragging, currentIndex, nextSlide, prevSlide, goToIndex]);

  // Event listeners pour souris
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    handleDragStart(e.clientX, e.clientY);
  }, [handleDragStart]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    handleDragMove(e.clientX, e.clientY);
  }, [handleDragMove]);

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    handleDragEnd(e.clientX);
  }, [handleDragEnd]);

  // Event listeners pour touch
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    handleDragStart(touch.clientX, touch.clientY);
  }, [handleDragStart]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    handleDragMove(touch.clientX, touch.clientY);
  }, [handleDragMove]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    const touch = e.changedTouches[0];
    handleDragEnd(touch.clientX);
  }, [handleDragEnd]);

  /* ---- métriques ---- */
  const total = reviews.length;
  const avg =
    total > 0
      ? Math.round((reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / total) * 10) / 10
      : 0;
  const uiTotal = Math.max(total, uiMinReviews);
  const recommendPct =
    total > 0
      ? Math.round(
        (reviews.filter((r) => Math.round(Number(r.rating || 0)) >= 4).length / total) * 100
      )
      : 0;
  const showRecommend = total >= 50;

  /* ---- Entrées (header + cards) ---- */
  useEffect(() => {
    if (!containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '#trust-header > *',
        { autoAlpha: initialFade, y: 12 },
        { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.08, ease: 'power2.out' }
      );
      gsap.fromTo(
        '.review-card',
        { autoAlpha: initialFade, y: 18 },
        { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.05, ease: 'power2.out', delay: 0.1 }
      );
    }, containerRef);
    return () => ctx.revert();
  }, [initialFade]);

  /* ---- Autoplay ---- */
  useEffect(() => {
    if (!isAutoplay || reviews.length === 0) return;
    
    const interval = setInterval(() => {
      nextSlide();
    }, autoplayDelayMs);
    
    return () => clearInterval(interval);
  }, [isAutoplay, autoplayDelayMs, nextSlide]);

  /* ---- Pause autoplay au hover ---- */
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    
    const onEnter = () => setIsAutoplay(false);
    const onLeave = () => !isDragging && setIsAutoplay(true);
    
    node.addEventListener('mouseenter', onEnter);
    node.addEventListener('mouseleave', onLeave);
    
    return () => {
      node.removeEventListener('mouseenter', onEnter);
      node.removeEventListener('mouseleave', onLeave);
    };
  }, [isDragging]);

  return (
    <section
      ref={containerRef}
      className={cn('relative overflow-hidden py-16 px-4 bg-white font-sans', className)}
      aria-label="Avis clients"
    >
      {/* Décor SVG subtil */}
      <TrustBackgroundTiles className="absolute -z-10 -top-8 -right-10 w-[520px] h-auto text-neutral-900/5" />

      <div className="max-w-7xl mx-auto">
        {/* ===== Header ===== */}
        <div id="trust-header" className="mb-10">
          <div className="flex flex-col items-center gap-4 text-center">
            {/* Badge Trustpilot premium */}
            <TrustpilotBadgePremium
              rating={trustpilot?.rating ?? (avg || 5)}
              count={trustpilot?.count ?? uiTotal}
              url={trustpilot?.url}
              label={trustpilot?.label ?? ratingLabel}
            />

            {showTitle && <h2 className="text-2xl md:text-4xl lg:text-5xl font-black tracking-tight text-neutral-900 font-brand">
              {title ?? `+ de ${uiTotal.toLocaleString('fr-FR')} avis vérifiés`}
            </h2>}

            <div className="flex items-center gap-2 text-sm text-neutral-600">
              <Stars value={avg || 5} size={16} color={TRUSTPILOT_GREEN} />
              <span className="whitespace-nowrap">
                {avg ? `${formatFr1(avg)}/5` : '5/5'}
                {showRecommend ? ` • ${recommendPct}% recommandent` : ''}
              </span>
            </div>
          </div>
        </div>

        {/* ===== Carousel ===== */}
        <div className="relative" aria-live="polite">
          {/* Boutons de navigation */}
          <button
            onClick={prevSlide}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/90 backdrop-blur-sm border border-neutral-200 flex items-center justify-center text-neutral-600 hover:text-neutral-900 hover:bg-white transition-all shadow-sm"
            aria-label="Avis précédent"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          
          <button
            onClick={nextSlide}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/90 backdrop-blur-sm border border-neutral-200 flex items-center justify-center text-neutral-600 hover:text-neutral-900 hover:bg-white transition-all shadow-sm"
            aria-label="Avis suivant"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          <div className="overflow-hidden">
            <div 
              ref={trackRef} 
              className="flex will-change-transform cursor-grab active:cursor-grabbing"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              {doubled.map((r, idx) => (
                <div key={`${r.id}-${idx}`} className="review-card flex-shrink-0 w-full md:w-1/3 lg:w-1/4 px-3">
                  <article className="bg-white rounded-2xl border border-neutral-200 p-6 h-full transition-all duration-300 hover:-translate-y-1 hover:shadow-sm">
                    {r.image && (
                      <div className={cn('mb-4 overflow-hidden rounded-xl w-full', imageClassName)}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={r.image}
                          alt={`Photo client ${r.author}`}
                          className="block w-full h-full object-cover"
                          loading="lazy"
                          draggable={false}
                        />
                      </div>
                    )}

                    <p className="text-neutral-800 text-sm leading-relaxed line-clamp-6 mb-4">{r.text}</p>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Stars value={Number(r.rating ?? 5)} size={14} color={TRUSTPILOT_GREEN} />
                        {r.verified && (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-1 text-white text-xs font-medium rounded-full"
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
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-neutral-100">
                      <p className="text-xs text-neutral-500">{r.author}</p>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          </div>

          {/* Indicateurs */}
          <div className="flex justify-center gap-2 mt-6">
            {Array.from({ length: reviews.length }).map((_, idx) => (
              <button
                key={idx}
                onClick={() => goToIndex(idx)}
                className={cn(
                  'w-2 h-2 rounded-full transition-all',
                  idx === currentIndex 
                    ? 'bg-neutral-600 w-6' 
                    : 'bg-neutral-300 hover:bg-neutral-400'
                )}
                aria-label={`Aller à l'avis ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}