//components/checkout/sogecommerce-form.tsx
'use client';

import { useEffect } from 'react';

type Props = {
  formToken: Record<string, string>; // ou `any` temporairement si tu n'as pas le type exact
};

export default function SogecommerceForm({ formToken }: Props) {
  useEffect(() => {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = '/api/proxy/sogecommerce';

    for (const [key, value] of Object.entries(formToken)) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = value;
      form.appendChild(input);
    }

    document.body.appendChild(form);
    form.submit();
  }, [formToken]);

  return <p>Redirection vers la page de paiement sécurisée…</p>;
}