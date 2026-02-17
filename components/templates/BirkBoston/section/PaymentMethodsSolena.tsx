'use client';

import Image from 'next/image';
import { useMemo } from 'react';
import { useShopConfig } from '@/hooks/use-shop-config';

type Pm = { name: string; file: string };

const ALL: Pm[] = [
    { name: 'CB', file: '/payment-methods/cb.svg' },
    { name: 'Visa', file: '/payment-methods/visa.svg' },
    { name: 'Mastercard', file: '/payment-methods/mastercard.svg' },
    // { name: 'Maestro', file: '/payment-methods/maestro.svg' },
    { name: 'Apple Pay', file: '/payment-methods/applepay.svg' },
    // { name: 'Google Pay', file: '/payment-methods/googlepay.svg' },
    // { name: 'Klarna', file: '/payment-methods/klarna.svg' },
    // { name: 'Mollie', file: '/payment-methods/mollie.svg' },
    // { name: 'PayPal', file: '/payment-methods/paypal.svg' },
];

// 👉 “Cartes bancaires + Apple Pay” (sans Maestro)
const FRESHMODE_ALLOWED = new Set(['CB', 'Visa', 'Mastercard', 'Apple Pay']);

function normalize(s: string) {
    return s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

export default function PaymentMethodsSolena() {
    const { shop } = useShopConfig();

    const methods = useMemo(() => {
        const slug = shop?.slug ? String(shop.slug).toLowerCase() : '';
        const name = shop?.name ? normalize(String(shop.name)) : '';
        const host =
            typeof window !== 'undefined'
                ? normalize(window.location.hostname || '')
                : '';

        const isSolena =
            slug.startsWith('freshmode') || name.includes('freshmode') || host.includes('freshmode');

        // Filtrage **toujours actif** (prod, preview et dashboard)
        return isSolena ? ALL.filter((m) => FRESHMODE_ALLOWED.has(m.name)) : ALL;
    }, [shop]);

    if (!methods.length) return null;

    return (
        <div className="flex flex-wrap gap-3 justify-center items-center mt-3">
            {methods.map((pm) => (
                <Image
                    key={pm.name}
                    src={pm.file}
                    alt={pm.name}
                    width={48}
                    height={28}
                    className="w-[50px] h-[40px] object-contain"
                    title={pm.name}
                    loading="lazy"
                    unoptimized
                />
            ))}
        </div>
    );
}