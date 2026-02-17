// app/layout.tsx
import "@/app/globals.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { Analytics } from "@vercel/analytics/next";
import { ThemeProvider } from "next-themes";
import { inter, montserrat } from "@/lib/fonts";
import { MetaPixel } from "@/components/dashboard/MetaPixel";

// app/layout.tsx (ou app/[locale]/layout.tsx si c’est le root chez toi)



export async function generateMetadata(): Promise<Metadata> {
  const h = headers();
  const host =
    (await h).get("x-forwarded-host") ||
    (await h).get("host") ||
    "www.freshmode-paris.com";

  // ✅ Meta (Facebook) Domain Verification – présent sur tout le domaine
  const verification: Metadata["verification"] = {
    other: {
      "facebook-domain-verification": "9ijk7fwogkd4jo3b814kt3oa1oh42o",
    },
  };

  const isSolena =
    host.includes("freshmode-paris.com") ||
    host.startsWith("freshmode.");

  if (isSolena) {
    // ====== Métadonnées BESTSHOWROOM (prod) ======
    return {
      metadataBase: new URL("https://www.freshmode-paris.com"),
      title: {
        default: "Freshmode Paris — Accessoires Mode",
        template: "%s · Freshmode Paris",
      },
      description:
        "Découvrez notre collection d'accessoires de mode : chaussures, sacs à main et bien plus. Style premium pour femmes et hommes. Livraison rapide et retours faciles.",
      alternates: {
        canonical: "https://www.freshmode-paris.com/fr/home",
      },
      openGraph: {
        title: "Freshmode Paris — Accessoires Mode",
        description:
          "Découvrez notre collection d'accessoires de mode : chaussures, sacs à main et bien plus. Style premium pour femmes et hommes. Livraison rapide et retours faciles.",
        url: "https://www.freshmode-paris.com/fr/home",
        siteName: "Freshmode Paris",
        type: "website",
      },
      verification, // ✅
    };
  }

  // ====== Fallback "Freshmode" ======
  const base = new URL(`https://${host}`);
  const titleBase = "Freshmode — Accessoires Mode | Chaussures & Sacs à Main";
  const desc =
    "Accessoires de mode tendance : chaussures, sacs à main pour femmes et hommes. Qualité premium, livraison rapide et retours faciles.";

  return {
    metadataBase: base,
    title: {
      default: titleBase,
      template: "%s · Freshmode",
    },
    description: desc,
    alternates: {
      canonical: base.toString(),
    },
    openGraph: {
      title: titleBase,
      description: desc,
      url: base.toString(),
      siteName: "Freshmode",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: titleBase,
      description: desc,
    },
    verification, // ✅
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${inter.variable} ${montserrat.variable}`}
    >
      <head />
      <body className="bg-[#F1FFF7] text-black font-sans antialiased" suppressHydrationWarning>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <MetaPixel />
          {children}
          <Analytics />
        </ThemeProvider>
      </body>
    </html>
  );
}
