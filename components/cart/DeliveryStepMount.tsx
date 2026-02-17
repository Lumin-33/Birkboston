//components/cart/DeliveryStepMount.tsx
'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import CartDrawer, { CartLine } from './CartDrawer';
import { useRouter, usePathname } from 'next/navigation';
import { useShopConfig } from '@/hooks/use-shop-config';
import { nanoid } from 'nanoid/non-secure';
import MyDeliverySteps from './MyDeliverySetps';

// hook facultatif – on ne casse rien si absent
let safeUseCart: any = null;
try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    safeUseCart = require('@/hooks/use-cart').useCart;
} catch { }

type Adapter = {
    addItem(line: CartLine): Promise<void> | void;
    inc(lineId: string): void;
    dec(lineId: string): void;
    remove(lineId: string): void;
    items: CartLine[];
    subtotal: number;
};

function makeLocalAdapter(): [Adapter, React.Dispatch<React.SetStateAction<CartLine[]>>] {
    const [items, setItems] = useState<CartLine[]>([]);
    const api: Adapter = {
        addItem: (line) =>
            setItems((prev) => {
                // merge par variant+size+bundleId+color
                const clr = (line as any).color || '';
                const key = `${line.variantId || ''}|${line.size || ''}|${line.bundleId || ''}|${clr}`;
                const idx = prev.findIndex((p) => {
                    const pClr = (p as any).color || '';
                    return `${p.variantId || ''}|${p.size || ''}|${p.bundleId || ''}|${pClr}` === key;
                });
                if (idx >= 0) {
                    const next = [...prev];
                    next[idx] = { ...next[idx], quantity: next[idx].quantity + line.quantity };
                    return next;
                }
                return [...prev, { ...line, lineId: line.lineId || nanoid(8) }];
            }),
        inc: (id) =>
            setItems((prev) => prev.map((p) => (p.lineId === id ? { ...p, quantity: p.quantity + 1 } : p))),
        dec: (id) =>
            setItems((prev) =>
                prev.map((p) => (p.lineId === id ? { ...p, quantity: Math.max(1, p.quantity - 1) } : p))
            ),
        remove: (id) => setItems((prev) => prev.filter((p) => p.lineId !== id)),
        items,
        subtotal: items.reduce((acc, it) => {
            const base = it.pairs?.prices?.totalNow != null ? it.pairs.prices.totalNow : (Number(it.price) || 0);
            return acc + base * (Number(it.quantity) || 1);
        }, 0),
    };
    // @ts-ignore
    return [api, setItems];
}

export default function MyDeliveryStepsMount() {
    // APRES — locale sûre
    const pathname = usePathname() || '/fr';
    const seg = pathname.split('/').filter(Boolean);
    const LOCALES = new Set(['fr', 'en', 'de', 'es', 'it', 'pt', 'nl']);
    const raw = (seg[0] || 'fr').toLowerCase();
    const locale = LOCALES.has(raw) ? raw : 'fr';

    const shopSlug = seg.includes('preview') ? seg[2] : seg[1]; // /fr/preview/[slug] or /fr/[shop]/...

    const { config } = useShopConfig(shopSlug);
    const router = useRouter();

    // --- adapter: useCart() si dispo, sinon local
    const hasHook = typeof safeUseCart === 'function';
    // @ts-ignore
    const cartHook = hasHook ? safeUseCart() : null;

    const [localApi] = makeLocalAdapter();

    const api: Adapter = hasHook
        ? {
            addItem: cartHook.addItem ?? cartHook.addToCart,
            inc:
                cartHook.inc ??
                cartHook.increment ??
                ((id: string) => cartHook.updateQty?.(id, (q: number) => q + 1)),
            dec:
                cartHook.dec ??
                cartHook.decrement ??
                ((id: string) => cartHook.updateQty?.(id, (q: number) => Math.max(1, q - 1))),
            remove: cartHook.remove ?? cartHook.removeItem,
            items: cartHook.items ?? [],
            subtotal:
                (cartHook.subtotal as number) ??
                (cartHook.items ?? []).reduce((acc: number, it: CartLine) => {
                    const base =
                        it.pairs?.prices?.totalNow != null ? it.pairs.prices.totalNow : (Number(it.price) || 0);
                    return acc + base * (Number(it.quantity) || 1);
                }, 0),
        }
        : localApi;

    const [open, setOpen] = useState(false);

    // -------- Event bus
    // - Toujours écouter 'cart:open' pour ouvrir le tiroir
    // - Écouter 'cart:add' UNIQUEMENT en mode local (sinon les lignes sont ajoutées 2x)
    useEffect(() => {
        const onOpen = () => setOpen(true);
        // @ts-ignore
        window.addEventListener('cart:open', onOpen);

        let onAdd: ((e: Event) => void) | null = null;

        if (!hasHook) {
            onAdd = (e: Event) => {
                const detail = (e as CustomEvent).detail as CartLine;
                api.addItem({ ...detail, lineId: detail.lineId || nanoid(8) });
                setOpen(true);
            };
            // @ts-ignore
            window.addEventListener('cart:add', onAdd);
            // @ts-ignore — compat ancien nom
            window.addEventListener('cart:add-item', onAdd);
        }

        return () => {
            // @ts-ignore
            window.removeEventListener('cart:open', onOpen);
            if (onAdd) {
                // @ts-ignore
                window.removeEventListener('cart:add', onAdd);
                // @ts-ignore
                window.removeEventListener('cart:add-item', onAdd);
            }
        };
    }, [api, hasHook]);

    // ------- cart config depuis DB
    const cartCfg = {
        freeShippingThreshold:
            config?.ui_config?.cart?.freeShippingThreshold ??
            config?.settings?.cart?.freeShippingThreshold ??
            80,
        showPaymentBadges:
            config?.ui_config?.cart?.showPaymentBadges ??
            config?.settings?.cart?.showPaymentBadges ??
            true,
        allowPromo:
            config?.ui_config?.cart?.allowPromo ??
            config?.settings?.cart?.allowPromo ??
            true,
        ctaLabel:
            config?.ui_config?.cart?.ctaLabel ??
            config?.settings?.cart?.ctaLabel ??
            'Finaliser ma commande',
        deliverySteps:
            config?.ui_config?.cart?.deliverySteps ?? [
                { label: 'Commandé', offsetDays: 0, icon: 'cart' },
                { label: 'Expédié', offsetDays: 2, icon: 'package' },
                { label: 'Livré', offsetDays: 5, icon: 'truck' },
            ],
    } as any;

    // dates réelles
    const deliverySteps = (
        cartCfg.deliverySteps as Array<{ label: string; offsetDays: number; icon?: any }>
    ).map((s) => {
        const d = new Date();
        d.setDate(d.getDate() + (Number.isFinite(+s.offsetDays) ? +s.offsetDays : 0));
        return { label: s.label, date: d, icon: s.icon };
    });

    // ------- promo
    const [discount, setDiscount] = useState(0);
    const handleApplyPromo = useCallback(
        async (code: string) => {
            try {
                const r = await fetch('/api/promo/validate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ code, items: api.items, shopId: config?.shop?.id }),
                });
                if (!r.ok) throw new Error(await r.text());
                const data = (await r.json()) as { amount?: number };
                const amt = Number(data?.amount ?? 0);
                setDiscount(-Math.abs(amt)); // montant négatif
                return -Math.abs(amt);
            } catch {
                if (code.toUpperCase() === 'TEST5') {
                    setDiscount(-5);
                    return -5;
                }
                return null;
            }
        },
        [api.items, config?.shop?.id]
    );

    // ------- checkout
    const gotoCheckout = useCallback(() => {
        router.push(`/${locale}/checkout`);
        setOpen(false);
    }, [router, locale]);

    const subtotal = useMemo(() => api.subtotal, [api.subtotal]);
    const total = useMemo(() => Math.max(0, subtotal + discount), [subtotal, discount]);

    // --------- 🔗 SYNC -> localStorage.checkout_cart + checkout_total
    const exportable = useMemo(() => {
        // normalise chaque ligne pour le checkout
        return (api.items || []).map((i: any) => {
            const productId =
                i.product_id ?? i.id ?? i.productId ?? i.variantId ?? i.product?.id ?? null;

            const unitPrice =
                Number.isFinite(+i.item_price) ? +i.item_price
                    : Number.isFinite(+i.price) ? +i.price
                        : Number.isFinite(+i?.product?.price_flash) ? +i.product.price_flash
                            : Number.isFinite(+i?.product?.price) ? +i.product.price
                                : 0;

            return {
                id: productId,
                product_id: productId,
                name: i.name ?? i.title ?? i.product?.name ?? '',
                image: i.image ?? i.image_url ?? (Array.isArray(i.images) ? i.images[0] : undefined),
                size: i.size ?? null,
                brand: i.brand ?? i.product?.brand ?? null,
                category: i.category ?? i.sub_category ?? i.product?.category ?? null,
                quantity: Number.isFinite(+i.quantity) ? +i.quantity : 1,
                price: unitPrice,
                item_price: unitPrice,
                // si bundle 2 paires, on expose totalNow pour un calcul identique côté checkout
                pairs: i?.pairs?.prices?.totalNow != null ? { prices: { totalNow: i.pairs.prices.totalNow } } : undefined,
            };
        });
    }, [api.items]);

    useEffect(() => {
        try {
            const json = JSON.stringify(exportable);
            localStorage.setItem('checkout_cart', json);
            // total exporté (utile pour relances / mais le Checkout recalcule de toute façon)
            localStorage.setItem('checkout_total', String(total));
            // notifier les autres composants/onglets
            window.dispatchEvent(new StorageEvent('storage', { key: 'checkout_cart', newValue: json }));
            window.dispatchEvent(new StorageEvent('storage', { key: 'checkout_total', newValue: String(total) }));
        } catch {
            // no-op
        }
    }, [JSON.stringify(exportable), total]);

    return (
        <MyDeliverySteps
            deliverySteps={deliverySteps}
        />
    );
}