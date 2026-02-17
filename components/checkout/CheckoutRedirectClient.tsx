'use client';

import React, { useEffect, useState } from 'react';
import SogecommerceAutoSubmit from './SogecommerceAutoSubmit';

type Props = { locale: string; sp: Record<string, string> };

const CheckoutRedirectClient: React.FC<Props> = ({ locale, sp }) => {
  const [formData, setFormData] = useState<Record<string, string> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const payload = {
      orderId: sp.order,
      orderTrackingId: sp.orderTrackingId || sp.order,
      amount: Number(sp.amount),
      customer: {
        email: sp.email,
        phone: sp.phone || '',
        firstName: sp.firstName || '',
        lastName: sp.lastName || '',
        address: sp.address || '',
        postalCode: sp.zip || sp.postalCode || '',
        zip: sp.zip || sp.postalCode || '',
        city: sp.city || '',
        country: (sp.country || 'FR').toUpperCase(),
        locale,
        shopDomain: sp.shopDomain || sp.shop || '',
      },
    };

    (async () => {
      try {
        const res = await fetch('/api/sogecommerce/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(await res.text());
        const json = await res.json();
        setFormData(json.formData as Record<string, string>);
      } catch (e: any) {
        setError(e?.message || 'create failed');
      }
    })();
  }, [locale, sp]);

  if (error) return <p className="text-red-600 text-sm">Erreur: {error}</p>;
  if (!formData) return <p>Préparation du paiement…</p>;
  return <SogecommerceAutoSubmit formData={formData} />;
};

export default CheckoutRedirectClient;
