"use client";

import Script from "next/script";

type TikTokInitProps = {
  pixelId?: string | null;
};

const ENV_PIXEL_ID = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID;

export default function TikTokInit({ pixelId }: TikTokInitProps) {
  const id = pixelId || ENV_PIXEL_ID;
  if (!id) return null;

  return (
    <Script
      id="tiktok-pixel-init"
      strategy="afterInteractive"
      dangerouslySetInnerHTML={{
        __html: `
          !function (w, d, t) {
            w.TiktokAnalyticsObject = t;
            var ttq = w[t] = w[t] || [];
            ttq.methods = [
              "page","track","identify","instances","debug","on","off","once",
              "ready","alias","group","enableCookie","disableCookie",
              "holdConsent","revokeConsent","grantConsent"
            ];
            ttq.setAndDefer = function (t, e) {
              t[e] = function () {
                t.push([e].concat(Array.prototype.slice.call(arguments)))
              }
            };
            for (var i = 0; i < ttq.methods.length; i++) {
              ttq.setAndDefer(ttq, ttq.methods[i])
            }
            ttq.load = function (e, n) {
              var r = "https://analytics.tiktok.com/i18n/pixel/events.js";
              ttq._i = ttq._i || {};
              ttq._i[e] = [];
              ttq._i[e]._u = r;
              ttq._t = ttq._t || {};
              ttq._t[e] = +new Date;
              ttq._o = ttq._o || {};
              ttq._o[e] = n || {};
              var a = document.createElement("script");
              a.type = "text/javascript";
              a.async = true;
              a.src = r + "?sdkid=" + e + "&lib=" + t;
              var s = document.getElementsByTagName("script")[0];
              s.parentNode.insertBefore(a, s)
            };
            ttq.load('${id}');
            ttq.page();
          }(window, document, 'ttq');
        `,
      }}
    />
  );
}
