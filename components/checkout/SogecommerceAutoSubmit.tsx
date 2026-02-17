'use client';

import { useEffect, useRef } from 'react';

type Props = { formData: Record<string, string> };

export default function SogecommerceAutoSubmit({ formData }: Props) {
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (formRef.current) formRef.current.submit();
  }, []);

  return (
    <form ref={formRef} method="POST" action="/api/proxy/sogecommerce">
      {Object.entries(formData).map(([key, value]) => (
        <input key={key} type="hidden" name={key} value={String(value)} />
      ))}
      <noscript><button type="submit">Continuer</button></noscript>
    </form>
  );
}
