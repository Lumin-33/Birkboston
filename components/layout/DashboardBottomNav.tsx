'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Package, ShoppingCart, Store, CalendarDays, BarChart2, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

type Item = { key: string; href: string; label: string; icon: React.ComponentType<any>; match?: (p: string) => boolean };

const ITEMS: Item[] = [
  { key: 'dashboard', href: '/dashboard', label: 'Accueil', icon: Home, match: (p) => p === '/dashboard' },
  { key: 'events',    href: '/dashboard/events', label: 'Événements', icon: CalendarDays, match: (p) => p.startsWith('/dashboard/events') },
  { key: 'products',  href: '/dashboard/products', label: 'Produits', icon: Package, match: (p) => p.startsWith('/dashboard/products') },
  { key: 'orders',    href: '/dashboard/orders', label: 'Commandes', icon: ShoppingCart, match: (p) => p.startsWith('/dashboard/orders') },
  { key: 'shops',     href: '/dashboard/shops', label: 'Boutiques', icon: Store, match: (p) => p.startsWith('/dashboard/shops') },
  { key: 'stats',     href: '/dashboard/stats', label: 'Stats', icon: BarChart2, match: (p) => p.startsWith('/dashboard/stats') },
  { key: 'settings',  href: '/dashboard/settings', label: 'Réglages', icon: Settings, match: (p) => p.startsWith('/dashboard/settings') },
];

export default function DashboardBottomNav({ enabledTabs }: { enabledTabs: string[] }) {
  const pathname = usePathname();

  // On garde un set réduit et on filtre selon habilitations
  const allowed = new Set(['dashboard', 'events', 'products', 'orders', 'shops', 'stats', 'settings', ...(enabledTabs || [])]);
  const items = ITEMS.filter((i) => allowed.has(i.key)).slice(0, 5); // 4–5 items max pour la lisibilité

  if (!items.length) return null;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 grid grid-cols-5 gap-1 border-t bg-white/95 px-1 py-1 backdrop-blur md:hidden"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 4px)' }}
      aria-label="Navigation tableau de bord"
    >
      {items.map(({ href, label, icon: Icon, match }) => {
        const active = match ? match(pathname) : pathname === href;
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex flex-col items-center justify-center rounded-lg px-2 py-1.5 text-[11px] leading-none',
              active ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'text-neutral-600 hover:bg-neutral-50'
            )}
            aria-current={active ? 'page' : undefined}
          >
            <Icon className={cn('h-5 w-5 mb-1', active ? 'opacity-100' : 'opacity-80')} />
            <span className="truncate">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
