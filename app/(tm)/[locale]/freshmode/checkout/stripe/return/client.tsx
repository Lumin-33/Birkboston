'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

export default function ReturnClient({ locale }: { locale: string }) {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const testEventCode = searchParams.get('test_event_code');

  useEffect(() => {
    // 🚨 LOG IMMÉDIAT POUR DÉBOGUER
    const currentHost = window.location.hostname;
    const currentProtocol = window.location.protocol;
    const fullUrl = window.location.href;

    console.log('[ReturnClient] ═══════════════════════════════════════');
    console.log('[ReturnClient] 🔍 CLIENT-SIDE DETECTION');
    console.log('[ReturnClient] Current hostname:', currentHost);
    console.log('[ReturnClient] Current protocol:', currentProtocol);
    console.log('[ReturnClient] Full URL:', fullUrl);
    console.log('[ReturnClient] Session ID:', sessionId);
    console.log('[ReturnClient] ═══════════════════════════════════════');

    // 🚨 DÉTECTE goarenapass.fr OU www.goarenapass.fr
    const isWrongDomain = currentHost.includes('goarenapass.fr') ||
      currentHost.includes('www.goarenapass.fr') ||
      currentHost === 'goarenapass.fr' ||
      currentHost === 'www.goarenapass.fr';

    console.log('[ReturnClient] Is wrong domain?', isWrongDomain);

    if (isWrongDomain && sessionId) {
      console.log('[ReturnClient] 🔴 DETECTED goarenapass.fr - REDIRECTING IMMEDIATELY!');

      // Construction stricte de l'URL correcte
      const correctUrl = new URL(`http://localhost:3000/${locale}/freshmode/checkout/stripe/return`);
      correctUrl.searchParams.set('session_id', sessionId);
      if (testEventCode) {
        correctUrl.searchParams.set('test_event_code', testEventCode);
      }

      const finalUrl = correctUrl.toString();
      console.log('[ReturnClient] ➡️ Redirecting to:', finalUrl);

      // Redirige avec window.location.replace (pas de back button possible)
      window.location.replace(finalUrl);
      return; // Stop execution
    }

    console.log('[ReturnClient] ✅ Correct domain detected, no redirect needed');
  }, [locale, sessionId, testEventCode]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-purple-50 to-white">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-200 border-t-purple-600"></div>
        </div>
        <p className="text-xl font-semibold text-gray-900">Traitement de votre paiement...</p>
        <p className="text-sm text-gray-600">Veuillez patienter quelques secondes</p>
        <p className="text-xs text-gray-400 font-mono bg-gray-50 p-2 rounded">
          Vérification du domaine en cours...
        </p>
      </div>
    </div>
  );
}
