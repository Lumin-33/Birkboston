'use client';

import { useEffect, useState } from 'react';

export function useBrowserTimeZone() {
  const [timeZone, setTimeZone] = useState<string | null>(null);

  useEffect(() => {
    if (typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
      const detectedTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      setTimeZone(detectedTimeZone);
    }
  }, []);

  return timeZone;
}
