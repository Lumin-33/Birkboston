'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/** 🔝 Force le scroll en haut à chaque navigation (pathname / query change) */
 export default function ScrollTopOnRoute({ behavior = 'auto' }: { behavior?: ScrollBehavior }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    // désactive la restauration automatique du scroll (Safari/Chrome)
    if ('scrollRestoration' in history) {
      const prev = history.scrollRestoration;
      history.scrollRestoration = 'manual';
      // restaure à l’unmount
      return () => {
        history.scrollRestoration = prev;
      };
    }
  }, []);

  useEffect(() => {
    // laisse le layout se peindre puis remonte tout en haut
    const id = requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior });
    });
    return () => cancelAnimationFrame(id);
  }, [pathname, searchParams, behavior]);

  return null;
}
