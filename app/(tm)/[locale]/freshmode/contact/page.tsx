import "server-only";
import ContactSection from "@/components/templates/BirkBoston/section/ContactSection";
import GlobalHeader from "@/components/templates/BirkBoston/layout/GlobalHeader";
import GlobalFooter from "@/components/templates/BirkBoston/layout/GlobalFooter";
import { getShopBySlug } from "@/lib/shops";
export default async function ContactPage({ params }: { params: { locale: string } }) {
    const { locale } = await params;
    const shop = await getShopBySlug("freshmode");
    return (
        <>
            <GlobalHeader shop={shop || undefined} locale={locale} />
            <main className="max-w-3xl mx-auto w-full space-y-8">
                <h1 className="text-4xl font-extrabold text-center tracking-tight lg:text-5xl mb-8">
                    Contactez-nous
                </h1>
                <ContactSection />
            </main>
            <GlobalFooter />
        </>
    );
}
