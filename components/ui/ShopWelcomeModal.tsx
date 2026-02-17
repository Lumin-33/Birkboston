'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { cn } from '@/lib/utils';

type ShopWelcomeModalProps = {
  /** Nom de la boutique à afficher (ex: "Solena") */
  shopName: string;

  /** Titre principal, ex: "PROFITEZ DE 10 % DE RÉDUCTION" */
  headline?: string;

  /** Texte d’accroche sous le titre */
  subcopy?: string;

  /** Libellé du bouton principal */
  ctaLabel?: string;

  /** Libellé du bouton secondaire (fermer) */
  secondaryLabel?: string;

  /** Image (affichée à gauche sur desktop et en bandeau en mobile) */
  imageUrl?: string;

  /** Thème : noir sur blanc (par défaut) ou blanc sur noir */
  theme?: 'blackOnWhite' | 'whiteOnBlack';

  /** Ouverture automatique (non contrôlé) */
  defaultOpen?: boolean;

  /** Délai avant ouverture auto (ms) */
  delayMs?: number;

  /** Nombre de jours avant ré-affichage après fermeture/inscription */
  showAgainAfterDays?: number;

  /** Clé de stockage (localStorage) pour la persistance */
  storageKey?: string;

  /** Callback quand l’utilisateur soumet l’email */
  onSubscribe?: (email: string) => Promise<void> | void;

  /** CTA secondaire: callback quand on ferme sans s’inscrire */
  onDismiss?: () => void;

  /** Contrôle externe (optionnel) */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;

  /** Sélecteur d’ancre : on scroll à cette ancre au moment d’ouvrir (ex: "#product-showcase-anchor") */
  anchorSelector?: string;
};

const DAY = 24 * 60 * 60 * 1000;

function shouldBlock(storageKey: string, days: number) {
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return false;
    const ts = Number(raw);
    if (Number.isNaN(ts)) return false;
    return Date.now() - ts < days * DAY;
  } catch {
    return false;
  }
}

function markShown(storageKey: string) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(storageKey, String(Date.now()));
  } catch {}
}

export default function ShopWelcomeModal({
  shopName,
  headline = 'PROFITEZ DE 10 % DE RÉDUCTION',
  subcopy = "Inscrivez-vous pour recevoir une remise sur votre première commande et un accès exclusif à nos meilleures offres.",
  ctaLabel = "M'INSCRIRE",
  secondaryLabel = 'NON, MERCI',
  imageUrl,
  theme = 'blackOnWhite',
  defaultOpen = true,
  delayMs = 600,
  showAgainAfterDays = 14,
  storageKey = 'shop_welcome_modal_last_interaction',
  onSubscribe,
  onDismiss,
  open,
  onOpenChange,
  anchorSelector,
}: ShopWelcomeModalProps) {
  const controlled = typeof open === 'boolean';
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlled ? (open as boolean) : internalOpen;

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);

  // Auto-open (avec persistance)
  useEffect(() => {
    if (!defaultOpen || controlled) return;
    if (shouldBlock(storageKey, showAgainAfterDays)) return;

    const t = setTimeout(() => {
      setInternalOpen(true);
    }, Math.max(0, delayMs));

    return () => clearTimeout(t);
  }, [defaultOpen, controlled, delayMs, showAgainAfterDays, storageKey]);

  // Scroll jusqu’à l’ancre quand la modale s’ouvre
  useEffect(() => {
    if (!isOpen || !anchorSelector) return;
    const el = document.querySelector(anchorSelector);
    if (!el) return;
    // léger délai pour laisser la modale s’initialiser
    const t = setTimeout(() => {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    }, 20);
    return () => clearTimeout(t);
  }, [isOpen, anchorSelector]);

  // Body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  // Animations GSAP (overlay + panel)
  useLayoutEffect(() => {
    if (!isOpen || !overlayRef.current || !panelRef.current) return;

    const tl = gsap.timeline();
    tl.fromTo(overlayRef.current, { opacity: 0 }, { opacity: 1, duration: 0.18, ease: 'power2.out' })
      .fromTo(
        panelRef.current,
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.24, ease: 'power2.out' },
        '-=0.06'
      );

    const f = setTimeout(() => emailRef.current?.focus(), 120);

    return () => {
      tl.kill();
      clearTimeout(f);
    };
  }, [isOpen]);

  // Fermer
  const close = (persist = true) => {
    if (persist) markShown(storageKey);
    onOpenChange?.(false);
    if (!controlled) setInternalOpen(false);
  };

  // ESC pour fermer
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
        onDismiss?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onDismiss]);

  // Soumission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = emailRef.current?.value?.trim() || '';
    if (!email) {
      emailRef.current?.focus();
      return;
    }
    try {
      await onSubscribe?.(email);
    } finally {
      close(true);
    }
  };

  const palette = useMemo(() => {
    const isInverse = theme === 'whiteOnBlack';
    return {
      panelBg: isInverse ? 'bg-black' : 'bg-white',
      panelText: isInverse ? 'text-white' : 'text-gray-900',
      mutedText: isInverse ? 'text-gray-300' : 'text-gray-600',
      inputBg: isInverse ? 'bg-zinc-900' : 'bg-white',
      inputBorder: isInverse ? 'border-zinc-700' : 'border-gray-200',
      primaryBtn: isInverse ? 'bg-white text-black hover:bg-white/90' : 'bg-black text-white hover:bg-black/90',
      secondaryBtn: isInverse ? 'text-gray-300 hover:text-white' : 'text-gray-600 hover:text-gray-800',
      chipBg: isInverse ? 'bg-zinc-800 text-gray-200' : 'bg-gray-100 text-gray-800',
    };
  }, [theme]);

  if (!isOpen) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[1000] flex items-center justify-center px-3 sm:px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
    >
      <div
        className="absolute inset-0 bg-black/40"
        onClick={() => {
          close(true);
          onDismiss?.();
        }}
      />

      <div
        ref={panelRef}
        className={cn('relative w-full sm:max-w-md rounded-2xl shadow-xl overflow-hidden', palette.panelBg, palette.panelText)}
      >
        {/* Close */}
        <button
          type="button"
          aria-label="Fermer la fenêtre"
          onClick={() => {
            close(true);
            onDismiss?.();
          }}
          className={cn(
            'absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full',
            'bg-black/10 hover:bg-black/20 sm:bg-black/5 sm:hover:bg-black/10',
            theme === 'whiteOnBlack' ? 'text-white' : 'text-gray-700'
          )}
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor">
            <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 001.06-1.06L11.06 10l3.72-3.72a.75.75 0 10-1.06-1.06L10 8.94 6.28 5.22z" />
          </svg>
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-5">
          {/* Image : visible SUR MOBILE (bandeau en haut) et sur desktop (colonne à gauche) */}
          {imageUrl && (
            <div className="relative h-40 sm:h-auto sm:col-span-2 block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageUrl} alt="" className="h-full w-full object-cover" />
              <div className="absolute left-3 top-3">
                <span className={cn('text-sm font-semibold px-2 py-1 rounded', palette.chipBg)}>{shopName}</span>
              </div>
            </div>
          )}

          {/* Content */}
          <div className={cn('p-5 sm:col-span-3', !imageUrl && 'sm:col-span-5')}>
            {!imageUrl && (
              <div className="mb-2">
                <span className={cn('text-sm font-semibold px-2 py-1 rounded', palette.chipBg)}>{shopName}</span>
              </div>
            )}

            <h2 id="welcome-title" className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {headline}
            </h2>

            <p className={cn('mt-2 text-sm leading-relaxed', palette.mutedText)}>{subcopy}</p>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <label className="block text-xs uppercase tracking-wide mb-1 opacity-70">E-mail</label>
              <input
                ref={emailRef}
                type="email"
                required
                inputMode="email"
                autoComplete="email"
                placeholder="votre@email.com"
                className={cn(
                  'w-full rounded-md px-3 py-2 text-sm outline-none border',
                  palette.inputBg,
                  palette.inputBorder,
                  'placeholder:opacity-60'
                )}
              />
              <button type="submit" className={cn('w-full rounded-md px-4 py-2.5 text-sm font-semibold transition', palette.primaryBtn)}>
                {ctaLabel}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                close(true);
                onDismiss?.();
              }}
              className={cn('mt-2 w-full text-center text-xs font-medium underline', palette.secondaryBtn)}
            >
              {secondaryLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
