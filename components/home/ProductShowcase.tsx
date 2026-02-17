//components/home/ProductShowcase.tsx
'use client';

import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';
import { formatPrice } from '@/lib/formatPrice';
import { gsap } from 'gsap';
import MyDeliveryStepsMount from '../cart/MyDeliveryStepsMount';
import { toast } from "@/components/ui/use-toast";
import { Toaster } from "@/components/ui/toaster";
import { motion, AnimatePresence } from "framer-motion";
import { Gift, Gift as GiftIcon, Lock } from "lucide-react";

// @ts-ignore (le hook peut ne pas exister – on protège l'import)
let safeUseCart: any = null;
try { safeUseCart = require('@/hooks/use-cart').useCart; } catch { }

/* ---------- Types ---------- */
export type VariantImage = {
  id: string;
  label?: string;
  url?: string | null;
  swatch?: string | null;
  isDefault?: boolean;
  stock?: number | null;
  pairIndex?: number | null;
};

export type GiftResolved = {
  productId: string;
  quantity?: number;
  product?: {
    id: string;
    name: string;
    price: number | null;
    stock: number | null;
    image_url: string | null;
    slug: string | null;
  } | null;
};

export type BundleOption = {
  id: string;
  label: string;
  price?: number;
  oldPrice?: number;
  badgeLabel?: string;
  discountLabel?: string;
  secondPairFixedPrice?: number;
  secondPairPercentOff?: number;
  limitedOffer?: boolean;
  endsAt?: string | null;
  gifts?: string[];
  giftsValue?: number;
  giftProductsResolved?: GiftResolved[];
};

export type ProductShowcaseProps = {
  className?: string;
  title: string;
  description?: string
  reviewCount?: number;
  stars?: number;
  basePrice: number;
  oldPrice?: number;
  promoBadge?: string;
  stockLabel?: string;
  mainImageUrl?: string;
  images?: string[];
  colors?: { id: string; swatch: string }[];
  variants?: VariantImage[];
  sizes?: (string | number)[];
  bundleOptions?: BundleOption[];
  defaultBundleId?: string;
  onAddToCart?: (payload: {
    variant?: VariantImage | null;
    size?: string | number | null;
    bundleId?: string | null;
    quantity: number;
  }) => void;
};


const TRUSTPILOT_GREEN = '#00B67A';

/* ---------- Helpers prix ---------- */
const round2 = (n: number) => Math.round(n * 100) / 100;
const parsePercent = (txt?: string | null): number | null => {
  if (!txt) return null;
  const m = txt.replace(',', '.').match(/(-?\d+(?:\.\d+)?)\s*%/);
  return m ? Number(m[1]) : null;
};

/* ---------- Normalisation texte ---------- */
const normalizeTxt = (s?: string | null) =>
  (s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[’ʻʹʾ´`]/g, "'")
    .replace(/[\u2010-\u2015\u2212]+/g, "-")
    .replace(/\s+/g, " ")
    .trim();

const RE_TWO_GENERIC = new RegExp(
  String.raw`\b(?:(?:x|×)\s*2|2\s*(?:x|×)|` +
  String.raw`2\s*(?:paires?|pairs?|articles?|items?|produits?|pcs?|pieces?|packs?|bundles?|sets?|ensembles?)|` +
  String.raw`(?:lot|pack|set|bundle|coffret|kit|assortiment|box)\s*(?:de\s*)?2|` +
  String.raw`(?:duo|double|twin|couple)|` +
  String.raw`(?:2(?:e|eme|ème|nd)|second|deuxieme)\s*(?:paire|pair|item|article|pack|ensemble|piece|produit)|` +
  String.raw`buy\s*1\s*get\s*(?:1|2|2nd|one(?:\s*more)?)|b1g1|b1g2|` +
  String.raw`(?:%\s*.*\b2(?:e|eme|ème|nd)\b|\b2(?:e|eme|ème|nd)\b.*%\s*)` +
  String.raw`)`,
  'iu'
);

function pairsForBundle(b: BundleOption | null, baseUnitPrice: number): 1 | 2 {
  if (!b) return 1;
  if (b.secondPairFixedPrice != null || b.secondPairPercentOff != null) return 2;

  const txt = normalizeTxt([b.label, b.discountLabel, b.badgeLabel].filter(Boolean).join(" "));
  if (/^2\b/.test(txt)) return 2;
  if (RE_TWO_GENERIC.test(txt)) return 2;

  if (typeof b.price === "number" && b.price > baseUnitPrice + 0.009) return 2;
  return 1;
}

/* ---------- Dropdown miniature (couleur) ---------- */
type ThumbOption = { value: number; label: string; image?: string | null; swatch?: string | null };

function Thumb({ image, swatch, alt }: { image?: string | null; swatch?: string | null; alt?: string }) {
  return image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image} alt={alt || ''} className="h-5 w-5 rounded-full object-cover" draggable={false} />
  ) : (
    <span aria-hidden="true" className="h-5 w-5 rounded-full border" style={{ backgroundColor: swatch || '#e5e7eb' }} />
  );
}





/* ---------- FOMO panel ---------- */
function FomoBar({
  endsAt,
  gifts,
  giftsValue,
  giftProductsResolved,
  show
}: {
  endsAt?: string | null;
  gifts?: string[];
  giftsValue?: number;
  giftProductsResolved?: GiftResolved[];
  show: boolean
}) {
  const resolved = Array.isArray(giftProductsResolved)
    ? giftProductsResolved.filter(g => g?.product)
    : [];

  console.log("giftProductsResolved", giftProductsResolved);


  const count = resolved.length || (gifts?.length ?? 0);
  const value = giftsValue ?? 0;

  if (count === 0) return null;

  return (
    <div className="mt-6 rounded-lg border border-gray-200 bg-white shadow">
      {/* Bandeau titre */}
      <div className="bg-black text-white text-center text-sm font-bold px-1 py-2 rounded-box md:mx-10">
        {endsAt ? "AUJOURD’HUI SEULEMENT" : "OFFRE LIMITÉE"} : {count} cadeaux offerts{" "}
        {value > 0 && <span>(d’une valeur de {formatPrice(value)})</span>}
      </div>

      {/* Liste des cadeaux */}
      <div className="grid grid-cols-3 gap-4 p-4 text-center">
        {resolved.length > 0
          ? resolved.slice(0, 3).map((g, i) => {
            const p = g.product!;
            return (
              <div key={p.id ?? i} className="flex flex-col items-center">

                {/* Prix barré */}
                {p.price != null && p.price > 0 && (
                  <div className="text-xs text-white bg-black px-5 rounded-full line-through mb-1">
                    {formatPrice(p.price)}
                  </div>
                )}

                {/* Image cadeau */}
                {
                  !show &&
                  <Gift />
                }
                {p.image_url ? (
                  <motion.img
                    animate={{ scale: show ? 1 : 0 }}
                    src={p.image_url}
                    alt={p.name || "cadeau"}
                    className="h-16 w-16 object-cover mb-2"
                  />
                ) : (
                  <div className="h-16 w-16 bg-gray-200 rounded mb-2" />
                )}



                {/* Nom cadeau */}
                <div className="text-sm font-medium text-gray-900">
                  {p.name}
                </div>
              </div>
            );
          })
          : gifts!.slice(0, 3).map((g, i) => (
            <div key={i} className="flex flex-col items-center">
              <div className="h-16 w-16 bg-gray-200 rounded mb-2" />
              <div className="text-sm font-medium text-gray-900 truncate">
                {g}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}





function ThumbSelect({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: ThumbOption[];
  value: number;
  onChange: (v: number) => void;
  ariaLabel: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<number>(() => Math.max(0, value));
  const rootRef = useRef<HTMLDivElement | null>(null);

  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 0 });

  useEffect(() => {
    if (typeof window !== 'undefined') setPortalRoot(document.body);
  }, []);

  const openMenu = () => {
    if (!rootRef.current) { setOpen(true); return; }
    const r = rootRef.current.getBoundingClientRect();
    setMenuPos({ top: r.bottom + window.scrollY, left: r.left + window.scrollX, width: r.width });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const recalc = () => {
      if (!rootRef.current) return;
      const r = rootRef.current.getBoundingClientRect();
      setMenuPos({ top: r.bottom + window.scrollY, left: r.left + window.scrollX, width: r.width });
    };
    window.addEventListener('scroll', recalc, true);
    window.addEventListener('resize', recalc);
    return () => {
      window.removeEventListener('scroll', recalc, true);
      window.removeEventListener('resize', recalc);
    };
  }, [open]);

  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => setActive(Math.max(0, options.findIndex((o) => o.value === value))), [value, options]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!open && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown')) {
      e.preventDefault();
      openMenu();
      return;
    }

    if (!open) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const opt = options[active];
      if (opt) {
        onChange(opt.value);
        setOpen(false);
      }
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const max = options.length - 1;
      let next = active;
      if (e.key === 'ArrowDown') next = Math.min(max, active + 1);
      if (e.key === 'ArrowUp') next = Math.max(0, active - 1);
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = max;
      setActive(next);
    }
  };

  return (
    <div
      ref={rootRef}
      className={cn('relative', className)}
      role="combobox"
      aria-expanded={open}
      aria-controls="color-listbox"
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      {/* Trigger */}
      <div
        className={cn(
          'flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 cursor-pointer select-none'
        )}
        onClick={(e) => { e.stopPropagation(); openMenu(); }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <Thumb image={current?.image} swatch={current?.swatch} alt={current?.label} />
        <span className="truncate">{current?.label}</span>
        <svg className="ml-auto h-4 w-4 text-gray-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" />
        </svg>
      </div>

      {/* Listbox */}
      {open && portalRoot && createPortal(
        <ul
          id="color-listbox"
          role="listbox"
          style={{
            position: 'absolute',
            top: menuPos.top,
            left: menuPos.left,
            width: menuPos.width,
            maxHeight: '16rem',
            overflow: 'auto',
            zIndex: 9999
          }}
          className={cn('mt-1 overflow-auto rounded-md border border-gray-200 bg-white shadow-lg focus:outline-none')}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {options.map((o, i) => {
            const selected = o.value === value;
            const activeRow = i === active;
            return (
              <li
                key={`${o.value}-${o.label}`}
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange(o.value);
                  setOpen(false);
                }}
                className={cn(
                  'flex cursor-pointer items-center gap-2 px-3 py-2 text-sm',
                  activeRow ? 'bg-gray-100' : '',
                  selected ? 'font-medium' : 'font-normal'
                )}
              >
                <Thumb image={o.image} swatch={o.swatch} alt={o.label} />
                <span className="truncate">{o.label}</span>
              </li>
            );
          })}
        </ul>,
        portalRoot
      )}
    </div>
  );
}

/* =================================================== */
/*              PRODUCT SHOWCASE PRINCIPAL             */
/* =================================================== */

export default function ProductShowcase(props: ProductShowcaseProps) {
  const {
    className,
    title,
    description,
    reviewCount = 0,
    stars = 0,
    basePrice,
    oldPrice,
    promoBadge,
    stockLabel,
    mainImageUrl = '',
    images = [],
    colors = [],
    variants = [],
    sizes = [],
    bundleOptions = [],
    defaultBundleId,
    onAddToCart,
  } = props;


  const [isLimitedOfferSelected, setIsLimitedOfferSelected] = useState(false);


  // gestion de cadeau
  const globalFomo = useMemo(() => {
    if (!bundleOptions || bundleOptions.length === 0) return null;

    // On cherche un bundle qui a une offre spéciale (même logique que dans la map)
    const candidate = bundleOptions.find(
      b =>
        b.limitedOffer ||
        b.endsAt ||
        (b.giftProductsResolved && b.giftProductsResolved.length > 0) ||
        (b.gifts && b.gifts.length > 0)
    );

    if (!candidate) return null;

    return {
      endsAt: candidate.endsAt,
      gifts: candidate.gifts,
      giftsValue: candidate.giftsValue,
      giftProductsResolved: candidate.giftProductsResolved,
    };
  }, [bundleOptions]);

  // ✅ État pour gérer le chargement initial
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (title && basePrice > 0 && (mainImageUrl || images.length > 0 || variants.length > 0)) {
      setIsInitialized(true);
    }
  }, [title, basePrice, mainImageUrl, images.length, variants.length]);

  const cart = (() => { try { return safeUseCart?.(); } catch { return undefined; } })();

  // ---- Variantes normalisées
  const normalizedVariants: VariantImage[] = useMemo(() => {
    if (Array.isArray(variants) && variants.length) {
      return variants.filter(Boolean).map((v, i) => ({
        id: v.id || `v-${i}`,
        url: v.url ?? null,
        label: v.label || `Paire ${i + 1}`,
        swatch: v.swatch ?? null,
        isDefault: !!v.isDefault,
        stock: v.stock ?? null,
        pairIndex: v.pairIndex ?? i,
      }));
    }
    if (Array.isArray(images) && images.length) {
      return images.map((url, i) => ({
        id: `img-${i}`,
        url,
        label: colors?.[i]?.id || `Paire ${i + 1}`,
        swatch: colors?.[i]?.swatch ?? null,
        isDefault: i === 0,
        stock: null,
        pairIndex: i,
      }));
    }
    return [];
  }, [variants, images, colors]);

  // ---- Variante active (mode 1 paire)
  const defaultIndex = useMemo(() => {
    const i = normalizedVariants.findIndex((v) => v.isDefault);
    return i >= 0 ? i : 0;
  }, [normalizedVariants]);

  const [activeIndex, setActiveIndex] = useState<number>(defaultIndex);
  useEffect(() => setActiveIndex(defaultIndex), [defaultIndex]);
  const activeVariant = normalizedVariants[activeIndex] ?? null;

  const [activeColorId, setActiveColorId] = useState<string | null>(colors[0]?.id ?? null);
  const activeColorLabel = useMemo(() => {
    return normalizedVariants.length ? normalizedVariants[activeIndex]?.label ?? null : activeColorId ?? null;
  }, [normalizedVariants, activeIndex, activeColorId]);

  // ---- Bundles
  const [bundleId, setBundleId] = useState<string | null>(defaultBundleId ?? bundleOptions[0]?.id ?? null);


  const bestBundleId = useMemo(() => {
    let bestId: string | null = null;
    let bestSave = -Infinity;
    for (const b of bundleOptions) {
      const ref = oldPrice ?? basePrice;
      const { totalOld, totalNow } = computeBundleTotals(basePrice, ref, b, 2);
      const baseOld = totalOld ?? totalNow;
      const save = baseOld - totalNow;
      if (save > bestSave + 0.009) {
        bestSave = save;
        bestId = b.id;
      }
    }
    return bestId;
  }, [bundleOptions, basePrice, oldPrice]);

  const selectedBundle = useMemo(() => bundleOptions.find((b) => b.id === bundleId) ?? null, [bundleId, bundleOptions]);

  // ---- Taille / quantité
  const [activeSize, setActiveSize] = useState<string | number | null>(null);
  const [qty, setQty] = useState<number>(1); // ✅ pas de 0

  // ---- Config paires (bundle)
  const pairCount = useMemo(() => pairsForBundle(selectedBundle, basePrice), [selectedBundle, basePrice]);

  const safeIndex = (n: number) => Math.max(0, Math.min(n, Math.max(0, normalizedVariants.length - 1)));

  const [pair1VariantIdx, setPair1VariantIdx] = useState<number>(0);
  const [pair2VariantIdx, setPair2VariantIdx] = useState<number>(0);
  const [pair1Size, setPair1Size] = useState<string>('');
  const [pair2Size, setPair2Size] = useState<string>('');
  const [sameSize, setSameSize] = useState(false);

  const firstDifferent = useMemo(() => {
    if (!normalizedVariants.length) return 0;
    const other = normalizedVariants.findIndex((_, i) => i !== activeIndex);
    return other >= 0 ? other : 0;
  }, [normalizedVariants, activeIndex]);

  useEffect(() => {
    setPair1VariantIdx(safeIndex(activeIndex));
    setPair2VariantIdx(safeIndex(firstDifferent));
    setPair1Size('');
    setPair2Size('');
    setSameSize(false);
  }, [bundleId, activeIndex, firstDifferent]);

  useEffect(() => {
    if (sameSize) setPair2Size(pair1Size);
  }, [sameSize, pair1Size]);

  const isBundleWithPairs = pairCount >= 2;
  const needsPairData = isBundleWithPairs && (!pair1Size || !pair2Size);
  const disableCTA = qty < 1 || (!isBundleWithPairs && activeSize == null) || (isBundleWithPairs && needsPairData);

  const pair1Color = useMemo(() => normalizedVariants[pair1VariantIdx]?.label ?? null, [normalizedVariants, pair1VariantIdx]);
  const pair2Color = useMemo(() => normalizedVariants[pair2VariantIdx]?.label ?? null, [normalizedVariants, pair2VariantIdx]);
  const bundleColorKey = useMemo(() => (isBundleWithPairs ? [pair1Color || '', pair2Color || ''].join('|') : null), [isBundleWithPairs, pair1Color, pair2Color]);

  // ---- PRICING CORE
  const displayPrice = basePrice;
  const displayOldPrice = oldPrice;

  const refUnit = oldPrice ?? basePrice;
  const { unitPrice, secondPrice, totalNow, totalOld } = useMemo(() => {
    return computeBundleTotals(basePrice, refUnit, selectedBundle, isBundleWithPairs ? 2 : 1);
  }, [basePrice, refUnit, selectedBundle, isBundleWithPairs]);

  // ---- Hero + zoom
  const heroImage = useMemo(() => {
    if (isBundleWithPairs) {
      return normalizedVariants[pair1VariantIdx]?.url || mainImageUrl || '';
    }
    return activeVariant?.url || mainImageUrl || '';
  }, [isBundleWithPairs, normalizedVariants, pair1VariantIdx, activeVariant, mainImageUrl]);

  const [isHeroLoaded, setIsHeroLoaded] = useState(false);
  useEffect(() => setIsHeroLoaded(false), [heroImage]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [canZoom, setCanZoom] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [origin, setOrigin] = useState<string>('50% 50%');
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCanZoom(window.matchMedia('(hover: hover) and (pointer: fine)').matches);
    }
  }, []);

  // 📊 Tracking ViewContent
  useEffect(() => {
    if (typeof window !== 'undefined' && 'fbq' in window && isInitialized) {
      // @ts-ignore
      window.fbq('track', 'ViewContent', {
        content_name: title,
        content_ids: [defaultBundleId || 'product-default'],
        content_type: 'product',
        value: basePrice,
        currency: 'EUR'
      });
    }
  }, [isInitialized, title, defaultBundleId, basePrice]);
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canZoom || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setOrigin(`${Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * 100}% ${Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)) * 100}%`);
  };
  const handleMouseEnter = () => { if (canZoom) setZoom(1.12); };
  const handleMouseLeave = () => { if (canZoom) { setZoom(1); setOrigin('50% 50%'); } };

  const preload = useCallback((src?: string | null) => { if (src) { const img = new Image(); img.src = src; } }, []);

  // ---- Miniatures : clavier
  const handleThumbsKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const len = normalizedVariants.length;
    if (len === 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (isBundleWithPairs) setPair1VariantIdx((i) => (i + 1) % len);
      else setActiveIndex((i) => (i + 1) % len);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (isBundleWithPairs) setPair1VariantIdx((i) => (i - 1 + len) % len);
      else setActiveIndex((i) => (i - 1 + len) % len);
    }
  };

  /* ---------- Toggle & animation du panneau bundle ---------- */
  const GSAP_DUR = 0.18;
  const [expandedBundleId, setExpandedBundleId] = useState<string | null>(null);
  const configRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const pairs = pairsForBundle(selectedBundle, basePrice);
    setExpandedBundleId(pairs === 2 ? selectedBundle?.id ?? null : null);
  }, [bundleId, selectedBundle, basePrice]);

  useEffect(() => {
    if (!expandedBundleId) return;
    const el = configRefs.current[expandedBundleId];
    if (!el) return;
    gsap.fromTo(el, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: GSAP_DUR, ease: 'power2.out' });
  }, [expandedBundleId]);

  const handleBundleCardClick = (b: BundleOption) => {
    const isSelected = bundleId === b.id;
    const pairs = pairsForBundle(b, basePrice);

    if (isSelected) {
      if (pairs === 2) {
        if (expandedBundleId === b.id) {
          const el = configRefs.current[b.id];
          if (el) {
            gsap.to(el, {
              height: 0,
              opacity: 0,
              duration: GSAP_DUR,
              ease: "power2.in",
              onComplete: () => setExpandedBundleId(null),
            });
          } else {
            setExpandedBundleId(null);
          }
        } else {
          setExpandedBundleId(b.id);
        }
      }
      return;
    }

    // 👉 changement de bundle
    setBundleId(b.id);
    setExpandedBundleId(pairs === 2 ? b.id : null);

    // ✅ maj du state limitedOffer (true/false)
    setIsLimitedOfferSelected(!!b.limitedOffer);
  };



  /* ----- add to cart ----- */
  const openDrawer = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cart:open'));
      window.dispatchEvent(new CustomEvent('cart:toggle', { detail: true }));
    }
  };

  const genLineId = () => {
    const parts = [
      isBundleWithPairs ? 'bundle' : (activeVariant?.id ?? 'var'),
      !isBundleWithPairs ? String(activeSize ?? 'na') : 'bundle',
      bundleId ?? 'single',
      Date.now().toString(36),
      Math.random().toString(36).slice(2, 8),
    ];
    return parts.join('-');
  };

  const handleAddToCart = async () => {
    const quantity = Math.max(1, qty);
    const payload = {
      variant: isBundleWithPairs ? null : activeVariant ?? null,
      size: !isBundleWithPairs ? (activeSize ?? null) : null,
      bundleId,
      quantity,
    } as const;

    if (onAddToCart) {
      toast({ title: "Article ajouté", description: `${title} a été ajouté à votre panier.`, duration: 2500 });
      onAddToCart(payload);
      return openDrawer();
    }

    const lineId = genLineId();
    const line = {
      lineId,
      title,
      price: basePrice,
      oldPrice: oldPrice ?? null,

      imageUrl: heroImage || activeVariant?.url || null,
      product_id: bundleId || activeVariant?.id || 'default',

      variantId: isBundleWithPairs ? null : activeVariant?.id ?? null,
      variantLabel: isBundleWithPairs ? null : activeVariant?.label ?? null,

      color: isBundleWithPairs ? (pair1Color || bundleColorKey) : activeColorLabel,
      size: isBundleWithPairs ? (pair1Size || null) : (activeSize ?? null),

      bundleId,
      quantity,

      pairs: isBundleWithPairs
        ? {
          p1: {
            variantId: normalizedVariants[pair1VariantIdx]?.id ?? null,
            size: pair1Size || null,
            color: pair1Color || null,
            image: normalizedVariants[pair1VariantIdx]?.url ?? null,
          },
          p2: {
            variantId: normalizedVariants[pair2VariantIdx]?.id ?? null,
            size: (sameSize ? pair1Size : pair2Size) || null,
            color: pair2Color || null,
            image: normalizedVariants[pair2VariantIdx]?.url ?? null,
          },
          prices: { unitPrice, secondPrice, totalNow },
        }
        : null,
    };


    console.log("🛒 Line envoyé au cart:", JSON.stringify(line, null, 2));

    try {
      if (cart?.addItem || cart?.addToCart) {
        const fn = (cart.addItem ?? cart.addToCart) as (x: any) => Promise<any> | void;
        await fn(line);
      } else if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("cart:add", { detail: line }));
        window.dispatchEvent(new CustomEvent("cart:add-item", { detail: line }));
      }

      // 📊 Tracking AddToCart
      if (typeof window !== 'undefined' && 'fbq' in window) {
        // @ts-ignore
        window.fbq('track', 'AddToCart', {
          content_ids: [line.product_id || 'default'],
          content_name: line.title,
          content_type: 'product',
          value: line.price,
          currency: 'EUR'
        });
      }
    } finally {
      openDrawer();
    }
  };


  // --------- Helpers UI pour les cartes bundle ---------
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    const i = bundleOptions.findIndex((b) => b.id === bundleId);
    const el = cardRefs.current[i];
    if (!el) return;
    gsap.fromTo(el, { scale: 1.01 }, { scale: 1, duration: 0.12, ease: 'power1.out' });
  }, [bundleId, bundleOptions]);

  const metaForCard = (b: BundleOption) => {
    const pairs = pairsForBundle(b, basePrice);
    const totals = computeBundleTotals(basePrice, oldPrice ?? basePrice, b, pairs);
    const now = pairs === 2 ? totals.totalNow : totals.unitPrice;
    const old = pairs === 2 ? totals.totalOld : (oldPrice ?? null);
    const save = old != null ? round2(old - now) : null;
    return { pairs, now, old, save, rule: totals.ruleUsed, second: totals.secondPrice };
  };

  const bundleGroupRef = useRef<HTMLDivElement>(null);
  const onBundleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const idx = Math.max(0, bundleOptions.findIndex((b) => b.id === bundleId));
    const last = bundleOptions.length - 1;
    let next = idx;
    if (e.key === 'ArrowDown') next = idx === last ? 0 : idx + 1;
    if (e.key === 'ArrowUp') next = idx === 0 ? last : idx - 1;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = last;
    const id = bundleOptions[next]?.id;
    if (id) setBundleId(id);
  };

  const variantOptions: ThumbOption[] = useMemo(
    () =>
      normalizedVariants.map((v, i) => ({
        value: i,
        label: v.label ?? `Variante ${i + 1}`,
        image: v.url,
        swatch: v.swatch,
      })),
    [normalizedVariants]
  );

  const displayedVariantLabel = isBundleWithPairs
    ? normalizedVariants[pair1VariantIdx]?.label || `Paire ${pair1VariantIdx + 1}`
    : activeVariant?.label || `Paire ${activeIndex + 1}`;

  const onThumbClick = (i: number) => {
    if (isBundleWithPairs) setPair1VariantIdx(i);
    else setActiveIndex(i);
  };

  if (!isInitialized) {
    return (
      <section className={cn('w-full pt-20 sm:pt-24 lg:pt-32 scroll-mt-28 sm:scroll-mt-32', className)}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10">
          <div className="w-full">
            <div className={cn('relative overflow-hidden border border-gray-200 bg-white', 'w-screen max-w-none -mx-3', 'lg:w-full lg:max-w-full lg:mx-0', 'rounded-none lg:rounded-2xl')}>
              <div className="aspect-[4/3] w-full bg-gray-100 animate-pulse" />
            </div>
            <div className="mt-4">
              <div className="flex gap-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-10 w-10 rounded-full bg-gray-100 animate-pulse" />
                ))}
              </div>
            </div>
          </div>
          <div className="w-full">
            <div className="h-12 bg-gray-100 rounded animate-pulse mb-4" />
            <div className="h-4 bg-gray-100 rounded animate-pulse mb-4 w-32" />
            <div className="h-8 bg-gray-100 rounded animate-pulse mb-6 w-24" />
            <div className="h-12 bg-gray-100 rounded animate-pulse mb-6" />
            <div className="h-12 bg-gray-100 rounded animate-pulse" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={cn('w-full pt-20 sm:pt-24 lg:pt-5 scroll-mt-28 sm:scroll-mt-32', className)}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10">
        {/* LEFT — Hero + miniatures */}
        <div className="w-full">
          <div
            ref={containerRef}
            className={cn('relative overflow-hidden border border-gray-200 bg-white', 'w-screen max-w-none -mx-3', 'lg:w-full lg:max-w-full lg:mx-0', 'rounded-none lg:rounded-2xl')}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            {/* {promoBadge && (
              <div className="absolute left-3 top-3 z-10 inline-flex items-center rounded-md bg-black px-2 py-1 text-xs font-semibold text-white shadow">
                {promoBadge}
              </div>
            )} */}

            <div className="aspect-[4/3] w-full relative pt-30 p-5 md:p-0">
              {!isHeroLoaded && <div className="absolute inset-0 animate-pulse bg-gray-100" aria-hidden="true" />}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {heroImage ? (
                <img
                  key={heroImage}
                  src={heroImage}
                  alt={title}
                  loading="eager"
                  className={cn('absolute inset-0 h-full w-full object-cover transition-opacity duration-150', isHeroLoaded ? 'opacity-100' : 'opacity-0')}
                  style={{ transform: `scale(${zoom})`, transformOrigin: origin, transition: `opacity 150ms ease, transform 200ms ease`, willChange: canZoom ? 'transform' : undefined }}
                  onLoad={() => setIsHeroLoaded(true)}
                  draggable={false}
                />
              ) : (
                <div className="h-full w-full bg-gray-100" />
              )}
            </div>
          </div>

          {/* Miniatures */}
          <div className="pt-4 md:mt-4">
            {normalizedVariants.length > 0 ? (
              <>
                <div
                  className="flex gap-3 overflow-x-auto md:overflow-visible pb-2 pt-1 -mx-1 px-1 snap-x snap-mandatory"
                  role="radiogroup"
                  aria-label="Variantes"
                  onKeyDown={handleThumbsKeyDown}
                >
                  {normalizedVariants.map((v, i) => {
                    const isActive = isBundleWithPairs ? i === pair1VariantIdx : i === activeIndex;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => onThumbClick(i)}
                        onMouseEnter={() => preload(v.url)}
                        onFocus={() => preload(v.url)}
                        aria-label={`Sélectionner ${v.label || `Paire ${i + 1}`}`}
                        aria-checked={isActive}
                        role="radio"
                        title={v.label}
                        className={cn(
                          'shrink-0 snap-start h-10 w-10 rounded-full overflow-hidden border-2',
                          'focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-1',
                          isActive
                            ? 'border-black'
                            : 'border-gray-300 hover:border-gray-500'
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={v.url || ''}
                          alt=""
                          className="h-full w-full object-cover"
                          draggable={false}
                        />
                      </button>
                    );
                  })}
                </div>

                <p className="mt-2 text-sm text-gray-600" aria-live="polite">
                  Couleur&nbsp;:&nbsp;<span className="font-medium">{displayedVariantLabel}</span>
                </p>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {colors.map((c) => {
                  const isActive = activeColorId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setActiveColorId(c.id)}
                      aria-label={c.id}
                      title={c.id}
                      className={cn(
                        'h-9 w-9 rounded-full border-2',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-1',
                        isActive
                          ? 'border-black'
                          : 'border-gray-300 hover:border-gray-500'
                      )}
                      style={{ backgroundColor: c.swatch }}
                    />
                  );
                })}
                {activeColorId && (
                  <p className="w-full mt-2 text-sm text-gray-600" aria-live="polite">
                    Couleur&nbsp;:&nbsp;<span className="font-medium">{activeColorId}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT — Infos & actions */}
        <div className="w-full">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900">{title}</h1>

          {/* Rating */}
          <div className="mt-2 flex items-center gap-2 text-sm text-gray-600">
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <svg key={i} viewBox="0 0 20 20" className={cn('h-4 w-4', i < Math.round(stars) ? `text-[${TRUSTPILOT_GREEN}]` : 'text-gray-300')} fill="currentColor">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l-1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            {reviewCount > 0 && <span className="text-xs text-gray-500">({reviewCount} avis)</span>}
          </div>

          {/* Prix */}
          <div className="mt-4 flex items-end gap-3">
            <div className="text-3xl font-bold text-gray-900">{formatPrice(basePrice)}</div>
            {oldPrice != null && <div className="text-lg text-gray-400 line-through">{formatPrice(oldPrice)}</div>}
          </div>

          {/* Stock info */}
          {(activeVariant?.stock != null || stockLabel) && (
            <div className="mt-2 text-sm text-rose-600">
              {activeVariant?.stock != null
                ? activeVariant.stock > 0 && activeVariant.stock <= 3
                  ? `Plus que ${activeVariant.stock} en stock`
                  : activeVariant.stock > 0
                    ? `En stock`
                    : `Rupture`
                : stockLabel}
            </div>
          )}

          {/* ---------- Couleurs ---------- */}
          {normalizedVariants.length > 0 && (
            <div className="mt-6">
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Couleur&nbsp;:&nbsp;
                <span className="font-semibold">
                  {normalizedVariants[activeIndex]?.label || "Non spécifiée"}
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-3">
                {normalizedVariants.map((v, i) => {
                  const isActive = i === activeIndex;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setActiveIndex(i)}
                      aria-label={v.label}
                      title={v.label}
                      className={cn(
                        "h-10 px-3 rounded-full border-2 text-sm font-medium transition-all",
                        "focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-1",
                        isActive
                          ? "border-black bg-black text-white"
                          : "border-gray-300 bg-transparent text-gray-600 hover:border-gray-500"
                      )}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}



          {/* Pointure (1 paire) */}
          {sizes.length > 0 && (
            <div className="mt-6">
              <label className="mb-2 block text-sm font-medium text-gray-700">Pointure</label>
              <div className="relative max-w-xs">
                <select
                  className="w-full appearance-none rounded-md border border-gray-200 bg-white px-3 py-2 pr-10 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/70"
                  value={activeSize != null ? String(activeSize) : ''}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setActiveSize(e.target.value)}
                >
                  <option value="" disabled>Choisir votre pointure</option>
                  {sizes.map((sz) => (
                    <option key={String(sz)} value={String(sz)}>{String(sz)}</option>
                  ))}
                </select>
                <svg className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" />
                </svg>
              </div>
            </div>
          )}

          {/* ---------- Bundles ---------- */}
          {bundleOptions.length > 0 && (
            <div className="mt-6">
              <div className="mb-2 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">COMBINEZ & ÉCONOMISEZ</div>

              <div ref={bundleGroupRef} role="radiogroup" aria-label="Offres en lot" onKeyDown={onBundleKeyDown} className="space-y-3">
                {bundleOptions.map((b, i) => {
                  const selected = bundleId === b.id;
                  const best = b.id === bestBundleId;
                  const m = metaForCard(b);
                  const isExpanded = selected && m.pairs === 2 && expandedBundleId === b.id;

                  return (
                    <button
                      key={b.id}
                      ref={(el: HTMLButtonElement | null) => {
                        cardRefs.current[i] = el;
                      }}
                      type="button"
                      onClick={() => handleBundleCardClick(b)}
                      role="radio"
                      aria-checked={selected}
                      aria-expanded={isExpanded || undefined}
                      data-expanded={isExpanded ? 'true' : 'false'}
                      tabIndex={selected ? 0 : -1}
                      className={cn(
                        'relative w-full rounded-xl border p-4 text-left transition-all duration-200',
                        selected ? 'border-2 border-black shadow-md bg-white' : 'border border-gray-200 hover:border-gray-300 hover:shadow-sm bg-gray-50',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-black'
                      )}
                    >
                      {best && (
                        <span className="absolute -top-2 right-2 rounded bg-black px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">PLUS POPULAIRE</span>
                      )}

                      {(b.limitedOffer) && (
                        <span className="absolute -top-2 left-2 rounded bg-black px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                          Offre limitée
                        </span>
                      )}

                      <div className="flex items-start justify-between">
                        <div className="text-base font-semibold text-gray-900">{b.label}</div>
                        {m.save != null && m.save > 0 && (
                          <span className="ml-2 inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
                            Économisez {formatPrice(m.save)}
                          </span>
                        )}
                      </div>

                      {m.rule === 'percent' && b.secondPairPercentOff != null && (
                        <p className="mt-1 text-xs text-gray-600">Profitez de -{b.secondPairPercentOff}% sur la deuxième paire.</p>
                      )}
                      {b.discountLabel && <p className="mt-1 text-xs text-gray-600">{b.discountLabel}</p>}

                      <div className="mt-2 flex items-baseline justify-between">
                        <div className="text-xl font-bold text-gray-900">{formatPrice(m.now)}</div>
                        {m.old != null && <div className="text-sm text-gray-400 line-through">{formatPrice(m.old)}</div>}
                      </div>

                      {/* {(b.limitedOffer || b.endsAt || (b.giftProductsResolved && b.giftProductsResolved.length) || (b.gifts && b.gifts.length)) && (
                        <FomoBar
                          endsAt={b.endsAt}
                          gifts={b.gifts}
                          giftsValue={b.giftsValue}
                          giftProductsResolved={b.giftProductsResolved}
                        />
                      )} */}

                      {isExpanded && (
                        <div
                          ref={(el) => { configRefs.current[b.id] = el; }}
                          className="mt-3 rounded-lg border border-gray-200 bg-white p-3 overflow-hidden"
                          id={`bundle-panel-${b.id}`}
                          onClick={(e) => e.stopPropagation()}
                          onMouseDown={(e) => e.stopPropagation()}
                        >
                          <p className="mb-2 text-sm font-medium text-gray-700">Couleur, Taille</p>

                          <div className="space-y-3">
                            {/* Paire #1 */}
                            <div className="flex items-center gap-2">
                              <span className="w-5 shrink-0 text-xs font-medium text-gray-500">#1</span>

                              <ThumbSelect ariaLabel="Couleur paire 1" options={variantOptions} value={pair1VariantIdx} onChange={setPair1VariantIdx} className="flex-1 min-w-[140px]" />

                              <div className="relative w-28 min-w-[96px]">
                                <select
                                  aria-label="Pointure paire 1"
                                  className="w-full appearance-none rounded-md border border-gray-200 bg-white px-3 py-2 pr-8 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/70"
                                  value={pair1Size}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => setPair1Size(e.target.value)}
                                >
                                  <option value="" disabled>Choisir</option>
                                  {sizes.map((sz) => (
                                    <option key={String(sz)} value={String(sz)}>{String(sz)}</option>
                                  ))}
                                </select>
                                <svg className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                  <path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" />
                                </svg>
                              </div>
                            </div>

                            {/* Paire #2 */}
                            <div className="flex items-center gap-2">
                              <span className="w-5 shrink-0 text-xs font-medium text-gray-500">#2</span>

                              <ThumbSelect ariaLabel="Couleur paire 2" options={variantOptions} value={pair2VariantIdx} onChange={setPair2VariantIdx} className="flex-1 min-w-[140px]" />

                              <div className="relative w-28 min-w-[96px]">
                                <select
                                  aria-label="Pointure paire 2"
                                  className={cn('w-full appearance-none rounded-md border border-gray-200 bg-white px-3 py-2 pr-8 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/70', sameSize ? 'opacity-60 pointer-events-none' : '')}
                                  value={pair2Size}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => setPair2Size(e.target.value)}
                                  disabled={sameSize}
                                >
                                  <option value="" disabled>Choisir</option>
                                  {sizes.map((sz) => (
                                    <option key={String(sz)} value={String(sz)}>{String(sz)}</option>
                                  ))}
                                </select>
                                <svg className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                  <path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" />
                                </svg>
                              </div>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center gap-2 text-xs text-gray-600">
                            <input id="sameSize" type="checkbox" className="accent-black" checked={sameSize} onChange={(e) => setSameSize(e.target.checked)} />
                            <label htmlFor="sameSize">Même pointure pour les deux paires</label>
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            {/* <h1 className=' text-5xl'>icla non ?</h1> */}
            {/* Cadeaux globaux (hors bundle) */}

            {/* {globalFomo && (
              <div className="mt-4">
                <FomoBar
                  show={isLimitedOfferSelected}
                  endsAt={globalFomo.endsAt}
                  gifts={globalFomo.gifts}
                  giftsValue={globalFomo.giftsValue}
                  giftProductsResolved={globalFomo.giftProductsResolved}
                />
              </div>
            )} */}


          </div>

          {/* Quantité + CTA */}
          <div className="mt-6 space-y-3">
            <div className="w-full max-w-xs">
              {isBundleWithPairs && expandedBundleId && <div className="inline-flex w-full items-center justify-between rounded-xl border border-gray-200 bg-white p-1 shadow-sm">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Diminuer la quantité"
                  className="h-10 w-10 rounded-lg text-lg font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-black"
                >
                  −
                </button>

                <div className="min-w-[3rem] text-center text-base font-semibold text-gray-900" aria-live="polite">
                  {Math.max(1, qty)}
                </div>

                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q + 1))}
                  aria-label="Augmenter la quantité"
                  className="h-10 w-10 rounded-lg text-lg font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-black"
                >
                  +
                </button>
              </div>}
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={disableCTA}
              aria-disabled={disableCTA}
              className={cn('w-full rounded-xl py-4 text-center text-base font-semibold text-white shadow-md transition', 'focus:outline-none focus-visible:ring-2 focus-visible:ring-black active:scale-[0.99]', disableCTA ? 'bg-gray-300 cursor-not-allowed' : 'bg-black hover:bg-black/90')}
              title={disableCTA ? 'Sélectionnez les pointures pour chaque paire' : 'Ajouter au panier'}
            >
              Ajouter au panier
            </button>
            <MyDeliveryStepsMount />
            <div>{description || "Aucune description n'a été fournie pour ce produit."}</div>
          </div>
        </div>
      </div>
      <Toaster />
    </section>
  );
}

/* ---------- Logique de calcul centrale ---------- */
function computeBundleTotals(baseUnitPrice: number, referenceUnitPrice: number, bundle: BundleOption | null, pairs: 1 | 2) {
  const unit = round2(baseUnitPrice);
  const unitRef = round2(referenceUnitPrice);

  if (!bundle || pairs === 1) {
    return {
      unitPrice: unit,
      secondPrice: null,
      totalNow: unit,
      totalOld: unitRef !== unit ? unitRef : null,
      ruleUsed: 'single' as const,
    };
  }

  let second: number | null = bundle.secondPairFixedPrice != null ? round2(bundle.secondPairFixedPrice) : null;

  let rule: 'fixed' | 'percent' | 'from-total' = 'fixed';

  if (second == null) {
    const pctRaw = bundle.secondPairPercentOff ?? parsePercent(bundle.discountLabel) ?? parsePercent(bundle.label);
    if (pctRaw != null) {
      const pct = Math.min(100, Math.max(0, Math.abs(pctRaw)));
      second = round2(unit * (1 - pct / 100));
      if (second > unit) second = unit;
      rule = 'percent';
    }
  }

  if (second == null && bundle.price != null) {
    const totalProvided = round2(bundle.price);
    const computedSecond = round2(totalProvided - unit);
    second = Math.max(0, computedSecond);
    rule = 'from-total';
  }

  if (second == null) {
    second = unit;
    rule = 'from-total';
  }

  const totalNow = round2(unit + second);
  const totalOld = round2(unitRef * 2);

  return { unitPrice: unit, secondPrice: second, totalNow, totalOld, ruleUsed: rule };
}
