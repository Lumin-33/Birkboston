//app/[locale]/cart/page.tsx
import CartPageClient from '@/components/cart/CartPageClient';
import { locales } from '@/i18n/config';
import { CheckoutProvider } from '@/components/checkout/checkout-provider';
import { Truck, ShieldCheck, Smile, Users } from "lucide-react";

type PageProps = {
  params: { locale: string };
};


export default  async function CartPage({ params }: PageProps) {
   const { locale } =  params; // ✅
  return (
    <CheckoutProvider shopId="default-shop">
      <CartPageClient locale={locale} />

     <div className="w-full max-w-lg mx-auto space-y-6 py-12">
 <section
  className="
    w-full rounded-2xl
    bg-white/70 backdrop-blur-[6px] border border-[#ecd48c]/20
    shadow-lg px-6 py-7 flex flex-col gap-4
    glass-card
  "
>
  <div className="flex items-center gap-4">
    <Truck strokeWidth={2} className="lucide w-7 h-7 text-[#bfa46f]" />
    <span className="text-base font-semibold text-[#232526] tracking-tight">
      <span className="text-[#bfa46f] font-bold">Livraison gratuite</span> internationale en 2 à 8 jours ouvrés
    </span>
  </div>
  <div className="flex items-center gap-4">
    <ShieldCheck strokeWidth={2} className="lucide w-7 h-7 text-[#bfa46f]" />
    <span className="text-base font-semibold text-[#232526] tracking-tight">
      <span className="text-[#bfa46f] font-bold">Paiement 100% sécurisé</span>
    </span>
  </div>
  <div className="flex items-center gap-4">
    <Smile strokeWidth={2} className="lucide w-7 h-7 text-[#bfa46f]" />
    <span className="text-base font-semibold text-[#232526] tracking-tight">
      <span className="text-[#bfa46f] font-bold">Garantie satisfait ou remboursé 14j</span>
    </span>
  </div>
  <div className="flex items-center gap-4">
    <Users strokeWidth={2} className="lucide w-7 h-7 text-[#bfa46f]" />
    <span className="text-base font-semibold text-[#232526] tracking-tight">
      <span className="text-[#bfa46f] font-bold">+80 000 clients satisfaits</span>
    </span>
  </div>
</section>

</div>

     
    </CheckoutProvider>
  );
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}