// components/tracking/FacebookInit.tsx
"use client";

import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { FB_BY_NAMESPACE, TrackingNamespace } from "@/lib/tracking/namespaces";
import { trackFb, genEventId } from "@/lib/tracking/fb";

type Props = {
  /** Namespace courant (ex: "acces-concert" ou "shop-template") */
  namespace: TrackingNamespace;
  /** true = envoie PageView auto */
  sendPageView?: boolean;
};

/** Résout l’ID pixel + testEventCode à partir du namespace (fallback incluant TES variables) */
function resolveConfig(ns: TrackingNamespace) {
  const cfg = FB_BY_NAMESPACE[ns] || {};

  const pixelId =
    cfg.pixelId ||
    (ns === "acces-concert"
      ? process.env.NEXT_PUBLIC_FB_PIXEL_TEMPLATE_TICKETMASTER
      : undefined) ||
    process.env.NEXT_PUBLIC_FB_PIXEL_ID ||
    "";

  const testEventCode =
    cfg.testEventCode ||
    (ns === "acces-concert"
      ? process.env.NEXT_PUBLIC_FB_TEST_EVENT_CODE_TEMPLATE_TICKETMASTER
      : undefined) ||
    (typeof window !== "undefined"
      ? localStorage.getItem("fb-test-event-code") || ""
      : "");

  return { pixelId, testEventCode };
}

export default function FacebookInit({ namespace, sendPageView = true }: Props) {
  const { pixelId, testEventCode } = resolveConfig(namespace);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const sentRef = useRef<string | null>(null);

  // 🚀 Envoi centralisé du PageView
  useEffect(() => {
    if (!sendPageView || !pixelId) return;
    const key = pathname + "?" + searchParams.toString();
    if (sentRef.current === key) return;
    sentRef.current = key;

    const eventId = genEventId("PV");
    trackFb(
      namespace,
      "PageView",
      { content_type: "page", currency: "EUR" },
      { eventId }
    );
    // eslint-disable-next-line no-console
    console.log("[FB][PageView] sent", { eventId, namespace, key });
  }, [namespace, sendPageView, pathname, searchParams, pixelId]);

  if (!pixelId) return null;

  // clés LS namespacées (évite conflits si plusieurs templates)
  const extKey = `fb_external_id:${namespace}`;
  const testKey = `fb-test-event-code:${namespace}`;

  return (
    <>
      <Script
        id={`fb-pixel-init-${namespace}`}
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            (function () {
              !function(f,b,e,v,n,t,s){
                if(f.fbq) return;
                n=f.fbq=function(){ n.callMethod ? n.callMethod.apply(n,arguments) : n.queue.push(arguments) };
                if(!f._fbq) f._fbq=n;
                n.push=n; n.loaded=!0; n.version='2.0'; n.queue=[];
                t=b.createElement(e); t.async=!0; t.src=v;
                s=b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t,s);
              }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

              window.__fbInits = window.__fbInits || {};
              if (!window.__fbInits['${pixelId}']) {
                var __ext = null;
                try {
                  __ext =
                    localStorage.getItem('tm_uid') ||
                    localStorage.getItem('${extKey}') ||
                    localStorage.getItem('fb_external_id') ||
                    null;
                } catch(_) {}

                var __test = '${testEventCode || ""}';
                try {
                  if (!__test) {
                    var _lsNs = localStorage.getItem('${testKey}');
                    var _lsGlobal = localStorage.getItem('fb-test-event-code');
                    __test = _lsNs || _lsGlobal || '';
                  } else {
                    localStorage.setItem('${testKey}', __test);
                    localStorage.setItem('fb-test-event-code', __test);
                  }
                } catch(_) {}

                if (__ext) { fbq('init', '${pixelId}', { external_id: __ext }); }
                else       { fbq('init', '${pixelId}'); }

                if (__test) { try { fbq('set', 'test_event_code', __test); } catch(_) {} }

                window.__fbInits['${pixelId}'] = true;
              }
            })();
          `,
        }}
      />
      {sendPageView && (
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`}
            alt=""
          />
        </noscript>
      )}
    </>
  );
}
