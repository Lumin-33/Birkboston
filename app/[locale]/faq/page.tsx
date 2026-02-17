import FAQ from "@/components/FAQ";
import { getShopBySlug } from "@/lib/shops";
import GlobalHeader from "@/components/templates/BirkBoston/layout/GlobalHeader";
import GlobalFooter from "@/components/templates/BirkBoston/layout/GlobalFooter";

export default async function FAQPage({ params }: { params: { locale: string } }) {
  const { locale } = await params;
  const shop = await getShopBySlug("freshmode");

  return (
    <>
      <GlobalHeader shop={shop || undefined} locale={locale} />
      <main
        className="max-w-3xl mx-auto px-4 sm:px-8"
        style={{
          paddingTop: "15vh",
          minHeight: "85vh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-start",
        }}
      >
        <div style={{ minHeight: "6vh" }} />
        <h1 className="text-3xl sm:text-4xl font-extrabold mb-10 mt-12 text-center text-[#bfa46f] drop-shadow-lg tracking-tight">
          FAQ – Questions fréquentes
        </h1>
        <FAQ />
        <div style={{ minHeight: "10vh" }} />
      </main>
      <GlobalFooter />
    </>
  );
}
