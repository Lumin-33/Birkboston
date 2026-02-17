'use client';

import React, { useMemo } from 'react';
import { Package, Truck, ShoppingCart, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type DeliveryStep = { 
  label: string; 
  date: Date | string; 
  icon?: 'cart' | 'package' | 'truck' | 'check' 
};

export type DeliveryStepsProps = {
  deliverySteps?: DeliveryStep[];
  locale?: string;
};

function iconFor(step?: DeliveryStep['icon']) {
  switch (step) {
    case 'package': return Package;
    case 'truck': return Truck;
    case 'check': return CheckCircle2;
    default: return ShoppingCart;
  }
}

function isValidLocaleTag(l?: string | null) {
  if (!l) return false;
  try {
    return Intl.DateTimeFormat.supportedLocalesOf([l]).length > 0;
  } catch {
    return false;
  }
}

export default function MyDeliverySteps({ 
  deliverySteps = [], 
  locale = 'fr' 
}: DeliveryStepsProps) {
  
  const safeLocale = useMemo(() => (
    isValidLocaleTag(locale) ? locale : 'fr-FR'
  ), [locale]);

  if (deliverySteps.length === 0) return null;

  return (
    <div className="mt-2 rounded-lg border bg-white p-3">
      <div className="flex items-center justify-between gap-3">
        {deliverySteps.map((s, i) => {
          const Icon = iconFor(s.icon);
          const isLast = i === deliverySteps.length - 1;
          const d = new Date(s.date);

          return (
            <div 
              key={i} 
              className={cn('flex min-w-0 flex-1 items-center', !isLast && 'pr-2')}
            >
              <div className="flex w-full items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-black text-white">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium">{s.label}</div>
                  <div className="text-[11px] text-gray-500">
                    {d.toString() !== 'Invalid Date' 
                      ? d.toLocaleDateString(safeLocale) 
                      : ''}
                  </div>
                </div>
              </div>
              {!isLast && (
                <div className="mx-2 h-[2px] flex-1 rounded bg-gray-200" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
