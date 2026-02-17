import { getProducts } from "@/lib/products";
import { locales } from "@/i18n/config";
import ProductGridClientWrapper from "@/components/products/ProductGridClientWrapper";
import { Truck, ShieldCheck, Smile, Users } from "lucide-react";
import FooterOverlayGlassmorph from "@/components/FooterOverlayGlassmorph";
import { headers } from "next/headers";
import AvisClientStickyToast from "@/components/home/AvisClientStickyToast";

export interface ProductsPageProps {
  params: { locale: string };
}

async function fetchShopByDomain(hostname: string) {
  const res = await fetch(
    process.env.NEXT_PUBLIC_SITE_URL + "/api/shops",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hostname, custom_domain: hostname }),
      cache: "no-store",
    }
  );
  const data = await res.json();
  return data?.shop || null;
}

export default async function ProductsList({ params }: ProductsPageProps) {
  const { locale } = params;

  let host = "";
  if (typeof window === "undefined") {
    const h = headers();
    host = (await h).get("x-forwarded-host") || (await h).get("host") || "";
    host = host.replace(/^www\./, ""); // PATCH: enlève www. en prod
    if (!host) host = "freshmode.fr";
  } else {
    host = window.location.hostname.replace(/^www\./, "");
  }

  // LOG (temporaire pour debug prod)
  console.log("🔎 Host utilisé pour fetchShopByDomain:", host);

  const shop = await fetchShopByDomain(host);

  if (!shop) {
    return (
      <div className="p-10 text-center text-[#232526]">
        Maintenance…<br />
        Host détecté: <b>{host}</b>
      </div>
    );
  }

  const products = await getProducts("all");

  return (
    <div className="w-full min-h-screen font-sans bg-luxury-gold overflow-x-hidden pb-14 pt-10">
      <div className="container mx-auto px-2 sm:px-8 pt-40 sm:pt-48 pb-8">
        {/* TITRE + tagline + badges */}
        <h1 className="text-4xl md:text-5xl font-extrabold text-center uppercase tracking-widest mb-4 sm:mb-6">
          <span className="block text-[#232526] drop-shadow-[0_1.5px_0_#bfa46f]">
            Accédez Au <span className="text-[#c7a86a]">Luxe</span>
          </span>
          <span className="block md:inline text-[#c7a86a]">
            – Offres Flash & Stocks Exclusifs
          </span>
        </h1>
        <div className="flex flex-col items-center gap-2 mt-5 mb-6">
          <span className="inline-block text-lg md:text-xl text-[#232526] font-bold tracking-wide">
            Jusqu’à <span className="underline decoration-[#c7a86a] underline-offset-4">-70%</span> sur +300 articles.
            <span className="text-[#c7a86a] font-semibold"> Premier arrivé, premier servi.</span>
          </span>
          <span className="inline-block rounded-full px-5 py-2 text-sm font-semibold bg-[#fff7e1] text-[#c7a463] shadow border border-[#bfa46f]/30 mt-2 tracking-wide">
            <svg className="inline w-6 h-6 mr-1 -mt-1" fill="none" stroke="#c7a86a" strokeWidth="2.3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10v8a2 2 0 002 2h14a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v14" /></svg>
            Paiement 4x sans frais
          </span>
          <span className="mt-2 text-[15px] text-[#96824a] font-medium text-center">
            <b className="text-[#232526]">Dépêchez-vous</b> – les meilleurs deals partent en quelques heures.
          </span>
        </div>
        <div className="w-24 h-1 rounded-xl bg-gradient-to-r from-[#d4b483] via-[#fff7e1] to-[#bfa46f] mx-auto my-4" />
      </div>


      <section className="
        bg-[url('/images/carbon-fiber-light.svg')] bg-repeat bg-[length:120px]
        bg-gradient-to-br from-white/8 to-white/2
        shadow-2xl
        p-3 sm:p-8 max-w-7xl mx-auto
        rounded-xl
        text-[#232526]
        ">
        <ProductGridClientWrapper products={products} locale={locale} />
      </section>

      <section className="w-full flex flex-wrap text-[#232526] justify-center items-center gap-6 bg-[#efeae0] py-8 mt-12">
        {[
          { Icon: Truck, label: "Livraison gratuite" },
          { Icon: ShieldCheck, label: "Paiement sécurisé" },
          { Icon: Smile, label: "Satisfait ou remboursé 14 j" },
          { Icon: Users, label: "80 000+ clients" },
        ].map(({ Icon, label }, i) => (
          <div key={i} className="text-center px-3">
            <Icon strokeWidth={2.2} className="w-8 h-8 md:w-16 md:h-16 mx-auto pb-1 text-[#bfa46f]" />
            <span className="text-base font-semibold tracking-wide">{label}</span>
          </div>
        ))}
      </section>

      <FooterOverlayGlassmorph />


      {/* === STICKY AVIS TOAST MOBILE ONLY === */}
      <AvisClientStickyToast />
    </div>
  );
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}
