// hooks/use-cart.ts
'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { nanoid } from 'nanoid/non-secure';
import type { CartLine } from '@/components/cart/CartDrawer';

const STORAGE_KEY = 'drawer_cart_lines_v1';

// ---- store interne
let lines: CartLine[] = [];
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());
const subscribe = (cb: () => void) => { listeners.add(cb); return () => listeners.delete(cb); };
const getSnapshot = () => lines;

// snapshot serveur stable (évite boucles hydration)
const EMPTY_SERVER_SNAPSHOT: CartLine[] = [];
const getServerSnapshot = () => EMPTY_SERVER_SNAPSHOT;

const num = (v: unknown, d = 0) => {
  const n = typeof v === 'string' ? Number(v) : (v as number);
  return Number.isFinite(n) ? (n as number) : d;
};

function computeSubtotal(src: CartLine[]) {
  return src.reduce((acc, it: any) => {
    const unit =
      it?.pairs?.prices?.totalNow != null
        ? num(it.pairs.prices.totalNow)
        : num(it.price);
    return acc + unit * num(it.quantity, 1);
  }, 0);
}

function save() {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    }
  } catch {}
}

function load(): CartLine[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartLine[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// ---- helpers merge (même produit / même var / même taille / même bundle / même couleur)
function lineKey(l: CartLine) {
  const any = l as any;
  const clr = any.color ?? '';
  return `${any.title}|${any.variantId ?? ''}|${any.size ?? ''}|${any.bundleId ?? ''}|${clr}`;
}

// --- normalisation des arguments pour compat V1/V2
function normalizeToLine(args: any[]): CartLine {
  // Nouveau format: un seul objet ligne
  if (
    args.length === 1 &&
    args[0] &&
    typeof args[0] === 'object' &&
    ('title' in args[0] || 'quantity' in args[0] || 'price' in args[0])
  ) {
    const inLine = args[0] as Partial<CartLine>;
    const line: CartLine = {
      ...(inLine as CartLine),
      title: (inLine as any)?.title ?? 'Produit',
      price: num((inLine as any)?.price, 0),
      quantity: num((inLine as any)?.quantity, 1),
      lineId: (inLine as any)?.lineId ?? nanoid(8),
    };
    return line;
  }

  // Ancien format: (product, quantity, color, selectedSize) ou (product, quantity, color, selectedSize, lineOverride)
  const [product, quantity, color, selectedSize, lineOverride] = args;

  // Si un lineOverride objet est fourni, on le prend et on complète avec id/qty si besoin
  if (lineOverride && typeof lineOverride === 'object') {
    const base = lineOverride as CartLine;
    const ensured: CartLine = {
      ...base,
      lineId: base.lineId ?? nanoid(8),
      quantity: num((base as any).quantity ?? quantity, 1),
    };
    return ensured;
  }

  // Sinon on fabrique une ligne simple depuis l'objet produit
  if (product && typeof product === 'object') {
    const p = product as any;
    const line: CartLine = {
      lineId: nanoid(8),
      title: p.name ?? 'Produit',
      price: num(p.price, 0),
      oldPrice: p.old_price ?? null,
      imageUrl: p.image_url ?? (Array.isArray(p.images) ? p.images[0] : '') ?? '',
      variantId: undefined,
      variantLabel: color ?? null,
      color: color ?? null,
      size: selectedSize ?? null,
      bundleId: null as any,
      quantity: num(quantity, 1),
      // pas de pairs/prices en ancien format
    } as CartLine;
    return line;
  }

  throw new Error('use-cart:addItem arguments invalid');
}

export function useCart() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // hydratation depuis localStorage
  useEffect(() => {
    const initial = load();
    if (initial.length) {
      lines = initial.map((l) => ({ ...l, lineId: (l as any).lineId || nanoid(8) }));
      emit();
    }
  }, []);

  // écoute des events globaux (fallback ProductShowcase)
  useEffect(() => {
    const onAdd = (ev: Event) => {
      const detail = (ev as CustomEvent).detail;
      try {
        const line = normalizeToLine([detail]);
        pushLine(line);
      } catch {}
    };
    window.addEventListener('cart:add', onAdd as EventListener);
    window.addEventListener('cart:add-item', onAdd as EventListener);
    return () => {
      window.removeEventListener('cart:add', onAdd as EventListener);
      window.removeEventListener('cart:add-item', onAdd as EventListener);
    };
  }, []);

  function pushLine(input: CartLine) {
    const withId: CartLine = { ...input, lineId: (input as any).lineId || nanoid(8) };

    // merge sur clé logique (inclut la couleur)
    const k = lineKey(withId);
    const idx = lines.findIndex((p) => lineKey(p) === k);

    if (idx >= 0) {
      lines = lines.map((p, i) =>
        i === idx ? ({ ...p, quantity: num((p as any).quantity, 1) + num((withId as any).quantity, 1) } as CartLine) : p
      );
    } else {
      lines = [...lines, withId];
    }
    save();
    emit();
  }

  // add compatible V1/V2
  const add = (...args: any[]) => {
    const line = normalizeToLine(args);
    pushLine(line);
  };

  const inc = (id: string) => {
    lines = lines.map((l: any) =>
      l.lineId === id ? ({ ...l, quantity: num(l.quantity, 1) + 1 } as CartLine) : l
    );
    save(); emit();
  };

  const dec = (id: string) => {
    lines = lines.map((l: any) =>
      l.lineId === id ? ({ ...l, quantity: Math.max(1, num(l.quantity, 1) - 1) } as CartLine) : l
    );
    save(); emit();
  };

  const updateQty = (id: string, updater: (q: number) => number) => {
    lines = lines.map((l: any) =>
      l.lineId === id ? ({ ...l, quantity: Math.max(1, updater(num(l.quantity, 1))) } as CartLine) : l
    );
    save(); emit();
  };

  const remove = (id: string) => {
    lines = lines.filter((l: any) => l.lineId !== id);
    save(); emit();
  };

  const clear = () => { lines = []; save(); emit(); };

  // API compatible avec CartDrawerMount
  return {
    // données
    items,
    subtotal: computeSubtotal(items),

    // actions (plusieurs alias pour compat)
    addItem: add,
    addToCart: add,
    add, // why not :)
    inc,
    dec,
    increment: inc,
    decrement: dec,
    remove,
    removeItem: remove,
    updateQty,
    clear,
  };
}