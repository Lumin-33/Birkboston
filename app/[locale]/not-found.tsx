'use client';

import { Suspense } from 'react';
import { useTranslations } from 'next-intl';

function NotFoundContent() {
  let title = 'Page introuvable';
  let description = 'La page que vous cherchez n’existe pas.';

  try {
    const t = useTranslations('notFound');
    title = t('title');
    description = t('description');
  } catch (e) {
    // fallback par défaut si pas de traduction
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-4">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="text-muted-foreground mt-2">{description}</p>
    </div>
  );
}

export default function NotFoundPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Chargement…</div>}>
      <NotFoundContent />
    </Suspense>
  );
}
