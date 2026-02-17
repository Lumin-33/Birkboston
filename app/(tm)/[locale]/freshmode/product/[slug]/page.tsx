import Navbar from "@/components/ui/NavigationBar";
import Footer from "@/components/templates/BirkBoston/layout/GlobalFooter";
import ProductDetailsPage from "@/components/products/product-details-page";
import { getProductBySlug } from "@/lib/products";
import { getShopBySlug } from "@/lib/shops";
import { notFound } from "next/navigation";

interface PageProps {
    params: Promise<{
        slug: string;
        locale: string;
    }>;
}

export default async function ProductPage({ params }: PageProps) {
    const { slug, locale } = await params;

    // Fetch product and shop data
    const [product, shop] = await Promise.all([
        getProductBySlug(slug),
        getShopBySlug("freshmode"),
    ]);

    if (!product || !shop) {
        return notFound();
    }

    const { logoUrl = "" } = (shop.settings as any)?.navbar ?? {};

    return (
        <div className="min-h-screen flex flex-col">
            <Navbar
                logoUrl={logoUrl}
                links={(shop.settings as any)?.navbar?.navLinks ?? []}
                homeHref={`/${locale}/freshmode/home`}
            />
            <main className="flex-grow">
                <ProductDetailsPage product={product} locale={locale} />
            </main>
            <Footer />
        </div>
    );
}
