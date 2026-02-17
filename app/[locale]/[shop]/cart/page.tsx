import CartPageClient from "@/components/cart/CartPageClient";
import { CheckoutProvider } from "@/components/checkout/checkout-provider";
import { Truck, ShieldCheck, Smile, Users } from "lucide-react";
import { getShopBySlug } from "@/lib/shops";

type PageProps = {
  params: { locale: string; shop: string };
  searchParams: { tm?: string };
};

export default async function CartPage({ params, searchParams }: PageProps) {
  const { locale, shop } = params;
  const currentShop = await getShopBySlug(shop);

  if (!currentShop) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center">
        <h1 className="mb-2 text-2xl font-bold">Boutique introuvable</h1>
        <p>Ce shop n&apos;existe pas ou n&apos;est pas accessible.</p>
      </main>
    );
  }

  // ✅ panier de ta boutique existante (code d'origine)
  return (
    <CheckoutProvider shopId={currentShop.id}>
      <CartPageClient locale={locale} />

      <div className="mx-auto w-full max-w-lg space-y-6 py-12">
        <section
          className="
            glass-card w-full rounded-2xl border border-[#ecd48c]/20
            bg-white/70 px-6 py-7 shadow-lg backdrop-blur-[6px]
          "
        >
          <div className="flex items-center gap-4">
            <Truck strokeWidth={2} className="lucide h-7 w-7 text-[#bfa46f]" />
            <span className="text-base font-semibold tracking-tight text-[#232526]">
              <span className="font-bold text-[#bfa46f]">Livraison gratuite</span>{" "}
              internationale en 2 à 8 jours ouvrés
            </span>
          </div>
          <div className="flex items-center gap-4">
            <ShieldCheck strokeWidth={2} className="lucide h-7 w-7 text-[#bfa46f]" />
            <span className="text-base font-semibold tracking-tight text-[#232526]">
              <span className="font-bold text-[#bfa46f]">Paiement 100% sécurisé</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Smile strokeWidth={2} className="lucide h-7 w-7 text-[#bfa46f]" />
            <span className="text-base font-semibold tracking-tight text-[#232526]">
              <span className="font-bold text-[#bfa46f]">Garantie satisfait ou remboursé 14j</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Users strokeWidth={2} className="lucide h-7 w-7 text-[#bfa46f]" />
            <span className="text-base font-semibold tracking-tight text-[#232526]">
              <span className="font-bold text-[#bfa46f]">+80 000 clients satisfaits</span>
            </span>
          </div>
        </section>
      </div>
    </CheckoutProvider>
  );
}
