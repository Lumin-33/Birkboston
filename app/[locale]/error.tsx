'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  let title = 'Une erreur est survenue';
  let description = 'Veuillez réessayer ou revenir à l’accueil.';
  let home = 'Accueil';

  try {
    const t = useTranslations('error');
    title = t('title');
    description = t('description');
    home = t('home');
  } catch (e) {
    // fallback si les messages ne sont pas encore prêts
  }

  useEffect(() => {
    console.error('❌ Erreur capturée :', error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-4">
      <h1 className="text-4xl font-bold mb-4">{title}</h1>
      <p className="text-muted-foreground mb-6">{description}</p>

      <div className="flex flex-col sm:flex-row gap-4">
        <button
          onClick={reset}
          className="bg-black text-white px-4 py-2 rounded hover:bg-gray-800 transition"
        >
          Réessayer
        </button>
        <Link
          href="/"
          className="text-blue-600 underline hover:text-blue-800 transition"
        >
          {home}
        </Link>
      </div>
    </div>
  );
}