// app/(tm)/[locale]/freshmode/layout.tsx
import type { ReactNode } from "react";
import Script from "next/script";
import FacebookInit from "@/components/tracking/FacebookInit";

export const metadata = {
  verification: {
    other: {
      // Token Meta Business Manager (doit être strictement identique)
      "facebook-domain-verification": "9ijk7fwogkd4jo3b814kt3oa1oh42o",
    },
  },
};

export default function TicketmasterLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* Google Ads (gtag) */}
      <Script
        src="https://www.googletagmanager.com/gtag/js?id=AW-17390418596"
        strategy="afterInteractive"
      />
      <Script id="google-ads-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'AW-17390418596');
        `}
      </Script>

      {/* 🔒 Client error & unhandled promise logger (browser only) */}
      <Script id="client-error-hooks" strategy="afterInteractive">
        {`
          (function () {
            if (typeof window === 'undefined') return;

            // évite les doublons (HMR / navigations)
            var w = window;
            if (w.__tmErrHooks) return;
            w.__tmErrHooks = true;

            window.addEventListener('error', function (e) {
              try {
                console.error('[window.error]', e.message, e.filename, e.lineno, e.colno, e.error);
              } catch {}
            });

            window.addEventListener('unhandledrejection', function (e) {
              try {
                console.error('[unhandledrejection]', e.reason);
              } catch {}
            });
          })();
        `}
      </Script>

      {/* Facebook Pixel Init + PageView */}
      <FacebookInit namespace="freshmode" sendPageView />

      {children}
    </>
  );
}
