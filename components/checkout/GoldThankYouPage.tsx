"use client";

import ClearCartOnThankYou from "@/components/cart/ClearCartOnThankYou";
import FacebookPurchasePixel from "@/components/tracking/FacebookPurchasePixel";

type GoldThankYouPageProps = {
  fullOrder: any;
  orderItems: any[];
  paidAmount: number;
  orderDate: string;
  pixelProducts: any[];
  zip: string;
  hasAddress: boolean;
  displayAddress: string;
  messages: any;
};

export default function GoldThankYouPage({
  fullOrder,
  orderItems,
  paidAmount,
  orderDate,
  pixelProducts,
  zip,
  hasAddress,
  displayAddress,
  messages,
}: GoldThankYouPageProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-[#fcf8f3] to-[#f9f5ee] px-2 sm:px-0 pt-4 pb-12 flex flex-col items-center justify-start">
      <ClearCartOnThankYou />
      <FacebookPurchasePixel
        orderId={fullOrder.lead_human_order_id || fullOrder.order_id}
        amount={paidAmount}
        products={pixelProducts}
        email={fullOrder.email}
        phone={fullOrder.lead_phone ?? fullOrder.phone ?? ""}
        firstName={fullOrder.first_name ?? ""}
        lastName={fullOrder.last_name ?? ""}
        zip={zip}
        city={fullOrder.city ?? ""}
        country={fullOrder.country ?? ""}
      />

      <div className="w-full max-w-lg mx-auto mt-14">
        {/* Header */}
        <div className="flex flex-col items-center gap-2 mb-6">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#fff3cf] via-[#c7a463] to-[#bfa46f] flex items-center justify-center shadow-2xl border-4 border-white">
            <svg
              className="w-12 h-12 text-[#bfa46f]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.7"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-[#232526] font-serif text-center tracking-tight mb-2">
            {messages.checkout?.thankYou ?? "Merci pour votre commande !"}
          </h1>
          <div className="text-base sm:text-lg font-medium text-[#bfa46f] text-center">
            {messages.checkout?.confirmation ?? "Votre commande a bien été confirmée."}
          </div>
        </div>

        {/* Bloc récap */}
        <div className="bg-white/95 rounded-3xl shadow-2xl border border-[#f5e6c3] px-7 py-7 mb-6">
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:text-base font-medium text-[#232526]">
            <div>
              <span className="font-semibold block text-[#bfa46f]">N° commande</span>
              <span>{fullOrder.lead_human_order_id || fullOrder.order_id}</span>
            </div>
            <div>
              <span className="font-semibold block text-[#bfa46f]">Date</span>
              <span>{orderDate}</span>
            </div>
            <div>
              <span className="font-semibold block text-[#bfa46f]">Nom</span>
              <span>{fullOrder.first_name} {fullOrder.last_name}</span>
            </div>
            <div>
              <span className="font-semibold block text-[#bfa46f]">Email</span>
              <span className="break-all">{fullOrder.email}</span>
            </div>
            <div className="col-span-2">
              <span className="font-semibold block text-[#bfa46f]">Adresse</span>
              <span>
                {hasAddress ? displayAddress : (
                  <span className="italic text-gray-400">Adresse non renseignée</span>
                )}
              </span>
            </div>
            {(fullOrder.lead_phone || fullOrder.phone) && (
              <div className="col-span-2">
                <span className="font-semibold block text-[#bfa46f]">Téléphone</span>
                <span>{fullOrder.lead_phone ?? fullOrder.phone}</span>
              </div>
            )}
            <div>
              <span className="font-semibold block text-[#bfa46f]">Boutique</span>
              <span>{fullOrder.shop_name || ""}</span>
            </div>
            <div>
              <span className="font-semibold block text-[#bfa46f]">Statut</span>
              <span className="capitalize">
                {fullOrder.lead_status === "paid" ? "Payé" : (fullOrder.lead_status || "payé")}
              </span>
            </div>
            <div className="col-span-2">
              <span className="font-semibold block text-[#bfa46f]">Montant total payé</span>
              <span className="text-xl font-extrabold text-black">
                {typeof paidAmount === "number" ? `${paidAmount.toFixed(2)} €` : "—"}
              </span>
            </div>
          </div>

          {Array.isArray(orderItems) && orderItems.length > 0 && (
            <div className="mt-7">
              <div className="mb-3 text-base font-semibold text-[#bfa46f]">
                Produit(s) acheté(s)
              </div>
              <ul className="space-y-3 max-h-44 overflow-y-auto pr-1">
                {orderItems.map((item: any, idx: number) => (
                  <li key={idx} className="flex items-center gap-4">
                    <img
                      src={item.image_url_snapshot || item.image || "/placeholder.jpg"}
                      alt={item.title_snapshot || item.name}
                      className="w-16 h-16 object-cover rounded-2xl border border-[#f5e6c3] bg-[#faf7f2] shadow"
                      loading="lazy"
                    />
                    <div className="flex-1 flex flex-col truncate">
                      <span className="font-semibold text-[#232526] truncate">
                        {item.title_snapshot || item.name}
                      </span>
                      {item.size && (
                        <span className="text-gray-600">
                          Taille / Dimensions : <b>{item.size}</b>
                        </span>
                      )}
                      {item.quantity && (
                        <span className="text-gray-500">
                          Quantité : <b>{item.quantity}</b>
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* CTA retour boutique */}
        <div className="text-center mb-2">
          <a
            href={`https://${fullOrder.lead_custom_domain || fullOrder.shop_domain || (process.env.NEXT_PUBLIC_SITE_DOMAIN ?? "")}`}
            className="inline-block w-full py-4 rounded-2xl bg-gradient-to-r from-[#bfa46f] via-[#c7a463] to-[#232526] text-white text-base font-extrabold shadow-xl transition-all hover:brightness-110"
          >
            Retourner sur la boutique
          </a>
          <p className="mt-3 text-xs text-[#bfa46f]">
            Un email de confirmation vous a été envoyé.
          </p>
        </div>
      </div>
    </div>
  );
}
