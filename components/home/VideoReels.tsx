// components/home/VideoReels.tsx
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { cn } from '@/lib/utils';

export type ReelItem = {
  id: string;
  src: string;          // mp4/webm
  poster?: string;      // cover image
  title?: string;
  mutedDefault?: boolean;
};

type Props = {
  items: ReelItem[];
  className?: string;
  title?: string;
  onIndexChange?: (index: number) => void;
};

export default function VideoReels({
  items = [],
  className,
  title = 'La paire tendance de cet été',
  onIndexChange,
}: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<HTMLDivElement[]>([]);
  const videoRefs = useRef<HTMLVideoElement[]>([]);
  const progressRefs = useRef<HTMLDivElement[]>([]);
  const [active, setActive] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  const reels = useMemo(() => items.filter(Boolean), [items]);
  const count = reels.length;

  // Détection mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // ---------- helpers
  const scrollToIndex = (index: number) => {
    if (!scrollerRef.current) return;
    const i = Math.max(0, Math.min(count - 1, index));
    const card = cardRefs.current[i];
    if (!card) return;
    
    // Calcul différent pour mobile vs desktop
    if (isMobile) {
      // Sur mobile, on centre parfaitement la carte
      const containerWidth = scrollerRef.current.offsetWidth;
      const cardWidth = card.offsetWidth;
      const scrollLeft = card.offsetLeft - (containerWidth - cardWidth) / 2;
      
      scrollerRef.current.scrollTo({
        left: Math.max(0, scrollLeft),
        behavior: 'smooth',
      });
    } else {
      scrollerRef.current.scrollTo({
        left: card.offsetLeft - 16,
        behavior: 'smooth',
      });
    }
  };

  // ---------- GSAP reveal on mount
  useEffect(() => {
    cardRefs.current.forEach((card, i) => {
      if (!card) return;
      gsap.fromTo(
        card,
        { autoAlpha: 0, scale: 0.95 },
        { autoAlpha: 1, scale: 1, duration: 0.6, delay: 0.08 * i, ease: 'power2.out' }
      );
    });
  }, [count]);

  // ---------- IntersectionObserver avec seuil adapté pour mobile
  useEffect(() => {
    if (!count) return;

    const threshold = isMobile ? 0.8 : 0.7; // Seuil plus élevé sur mobile

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const videoId = (entry.target as HTMLElement).dataset.videoId!;
          const idx = videoRefs.current.findIndex((v) => v?.id === videoId);
          const video = videoRefs.current[idx];
          const progress = progressRefs.current[idx];

          if (!video) return;

          if (entry.isIntersecting && entry.intersectionRatio >= threshold) {
            // play (autoplay muted may fail on some browsers → ignore)
            video.play().catch(() => {});

            if (idx !== active) {
              setActive(idx);
              onIndexChange?.(idx);
            }

            // progress timeupdate
            const onTime = () => {
              const pct = !video.duration ? 0 : (video.currentTime / video.duration) * 100;
              if (progress) progress.style.width = `${pct}%`;
            };
            video.removeEventListener('timeupdate', onTime);
            video.addEventListener('timeupdate', onTime, { passive: true });

            // auto-slide quand la vidéo se termine
            const onEnded = () => {
              const next = idx + 1 < count ? idx + 1 : 0;
              setTimeout(() => scrollToIndex(next), 220);
            };
            video.removeEventListener('ended', onEnded);
            video.addEventListener('ended', onEnded);
          } else {
            video.pause();
          }
        });
      },
      { threshold: [threshold] }
    );

    cardRefs.current.forEach((card) => card && io.observe(card));
    return () => io.disconnect();
  }, [count, active, isMobile]);

  // ---------- keyboard navigation
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') scrollToIndex(active + 1);
      if (e.key === 'ArrowLeft') scrollToIndex(active - 1);
    };
    el.addEventListener('keydown', onKey as any);
    return () => el.removeEventListener('keydown', onKey as any);
  }, [active, count]);

  // ---------- drag-to-scroll optimisé pour mobile
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    let isDown = false;
    let startX = 0;
    let scrollLeft = 0;

    const onDown = (e: PointerEvent) => {
      isDown = true;
      el.setPointerCapture(e.pointerId);
      startX = e.pageX - el.offsetLeft;
      scrollLeft = el.scrollLeft;
      (el as HTMLElement).style.scrollBehavior = 'auto';
    };
    
    const onMove = (e: PointerEvent) => {
      if (!isDown) return;
      const x = e.pageX - el.offsetLeft;
      const walk = (x - startX) * (isMobile ? 1.5 : 2); // Sensibilité adaptée
      el.scrollLeft = scrollLeft - walk;
    };
    
    const onUp = (e: PointerEvent) => {
      if (!isDown) return;
      isDown = false;
      el.releasePointerCapture(e.pointerId);
      (el as HTMLElement).style.scrollBehavior = 'smooth';
      
      // Snap to nearest avec calcul optimisé mobile
      if (isMobile) {
        const containerWidth = el.offsetWidth;
        const cardWidth = cardRefs.current[0]?.offsetWidth ?? 280;
        const gap = 16;
        const scrollPosition = el.scrollLeft + containerWidth / 2;
        let closestIndex = 0;
        let minDistance = Infinity;
        
        cardRefs.current.forEach((card, index) => {
          if (!card) return;
          const cardCenter = card.offsetLeft + cardWidth / 2;
          const distance = Math.abs(scrollPosition - cardCenter);
          if (distance < minDistance) {
            minDistance = distance;
            closestIndex = index;
          }
        });
        
        scrollToIndex(closestIndex);
      } else {
        const cardW = cardRefs.current[0]?.offsetWidth ?? 280;
        const idx = Math.round(el.scrollLeft / (cardW + 16));
        scrollToIndex(idx);
      }
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointerleave', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointerleave', onUp);
    };
  }, [isMobile]);

  if (!count) return null;

  const prevDisabled = active === 0;
  const nextDisabled = active === count - 1;

  return (
    <section className={cn('w-full py-10 sm:py-12 lg:py-16', className)} aria-label="Vidéos">
      <div className="mb-6 flex items-center justify-between px-4 sm:px-0">
        <h2 className="text-2xl text-center font-bold sm:text-4xl flex-1">{title}</h2>
        <div className="hidden sm:flex items-center gap-2 ml-4">
          <button
            onClick={() => scrollToIndex(active - 1)}
            disabled={prevDisabled}
            aria-label="Vidéo précédente"
            className={cn(
              'h-10 w-10 rounded-full bg-white shadow-md flex items-center justify-center border',
              prevDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'
            )}
          >
            <span aria-hidden>◀</span>
          </button>
          <button
            onClick={() => scrollToIndex(active + 1)}
            disabled={nextDisabled}
            aria-label="Vidéo suivante"
            className={cn(
              'h-10 w-10 rounded-full bg-white shadow-md flex items-center justify-center border',
              nextDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'
            )}
          >
            <span aria-hidden>▶</span>
          </button>
        </div>
      </div>

      {/* Preview thumbnails pour mobile */}
      {isMobile && (
        <div className="mb-4 px-4">
          <div className="flex gap-2 overflow-x-auto pb-2">
            {reels.map((r, i) => (
              <button
                key={`preview-${r.id}`}
                onClick={() => scrollToIndex(i)}
                className={cn(
                  'shrink-0 w-16 h-20 rounded-lg overflow-hidden border-2 transition-all',
                  active === i 
                    ? 'border-gray-900 ring-2 ring-gray-900 ring-offset-1' 
                    : 'border-gray-200'
                )}
              >
                <img 
                  src={r.poster} 
                  alt={`Preview ${i + 1}`}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* scroller */}
      <div className="relative" role="region" aria-roledescription="carousel">
        <div
          ref={scrollerRef}
          className={cn(
            "flex md:gap-4 pb-6 overflow-x-auto snap-x snap-mandatory scroll-smooth outline-none",
            isMobile 
              ? "px-2" // Padding uniforme sur mobile
              : "-mx-4 px-4" // Padding négatif sur desktop
          )}
          tabIndex={0}
          aria-label="Carrousel de vidéos"
        >
          {reels.map((r, i) => {
            const muted = r.mutedDefault ?? true;
            return (
              <div
                key={r.id}
                ref={(n) => {
                  if (n) cardRefs.current[i] = n;
                }}
                data-video-id={r.id}
                className={cn(
                  "video-reel-card snap-center shrink-0 transition opacity-0 scale-95",
                  isMobile 
                    ? "w-[85vw] max-w-[320px]" // Largeur adaptée mobile
                    : "w-[80%] sm:w-[270px]"   // Largeur desktop
                )}
                role="group"
                aria-roledescription="slide"
                aria-label={`Vidéo ${i + 1} sur ${count}`}
              >
                <div className="relative rounded-xl overflow-hidden shadow-lg bg-gray-900 aspect-[9/16] h-[460px] sm:h-[480px]">
                  <video
                    id={r.id}
                    ref={(n) => {
                      if (n) videoRefs.current[i] = n;
                    }}
                    className="h-full w-full object-cover"
                    poster={r.poster}
                    playsInline
                    muted={muted}
                    preload="metadata"
                  >
                  
                    <source src={r.src} />
                  </video>

                  {/* Play overlay */}
                  <button
                    className="play-button absolute inset-0 z-10 flex items-center justify-center focus:outline-none"
                    aria-label="Lecture/Pause"
                    onClick={() => {
                      const v = videoRefs.current[i];
                      if (!v) return;
                      if (v.paused) v.play().catch(() => {});
                      else v.pause();
                    }}
                  >
                    <div className="play-circle w-16 h-16 rounded-full bg-black/40 backdrop-blur-sm border border-white/25 flex items-center justify-center transition-all hover:scale-110">
                      <svg viewBox="0 0 24 24" className="h-6 w-6 text-white" fill="currentColor">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </button>

                  {/* mute */}
                  <button
                    className="mute-button absolute right-3 top-3 z-20 h-10 w-10 rounded-full bg-black/40 text-white backdrop-blur-sm border border-white/25 flex items-center justify-center focus:outline-none transition-all hover:scale-110"
                    aria-label="Activer/Désactiver le son"
                    onClick={() => {
                      const v = videoRefs.current[i];
                      if (!v) return;
                      v.muted = !v.muted;
                    }}
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                      <path d="M3 10v4h4l5 5V5L7 10H3zm13.5 2a4.5 4.5 0 00-2.5-4v8a4.5 4.5 0 002.5-4z" />
                    </svg>
                  </button>

                  {/* progress */}
                  <div className="progress-bar absolute bottom-0 left-0 right-0 h-1 bg-gray-800">
                    <div
                      ref={(n) => {
                        if (n) progressRefs.current[i] = n;
                      }}
                      className="progress-fill h-full bg-white transition-all duration-100"
                      style={{ width: 0 }}
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <h3 className="font-medium text-gray-900 line-clamp-1 text-center sm:text-left">
                    {r.title || 'Reel'}
                  </h3>
                </div>
              </div>
            );
          })}
        </div>

        {/* pagination dots */}
        <div className="mt-4 flex items-center justify-center">
          <div className="flex gap-2">
            {reels.map((_, i) => (
              <button
                key={i}
                aria-label={`Aller à la vidéo ${i + 1}`}
                onClick={() => scrollToIndex(i)}
                className={cn(
                  'h-2.5 w-2.5 rounded-full transition-all',
                  active === i ? 'bg-gray-900 scale-125' : 'bg-gray-300 hover:bg-gray-400'
                )}
              />
            ))}
          </div>
        </div>

        {/* small-screen arrows under dots */}
        <div className="mt-3 flex items-center justify-center gap-4 sm:hidden">
          <button
            onClick={() => scrollToIndex(active - 1)}
            disabled={prevDisabled}
            aria-label="Vidéo précédente"
            className={cn(
              'rounded-full border px-4 py-2 text-sm font-medium transition-all',
              prevDisabled ? 'opacity-50 cursor-not-allowed bg-gray-100' : 'hover:bg-gray-50 active:scale-95'
            )}
          >
            ◀ Précédente
          </button>
          <button
            onClick={() => scrollToIndex(active + 1)}
            disabled={nextDisabled}
            aria-label="Vidéo suivante"
            className={cn(
              'rounded-full border px-4 py-2 text-sm font-medium transition-all',
              nextDisabled ? 'opacity-50 cursor-not-allowed bg-gray-100' : 'hover:bg-gray-50 active:scale-95'
            )}
          >
            Suivante ▶
          </button>
        </div>
      </div>
    </section>
  );
}