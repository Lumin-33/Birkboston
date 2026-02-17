//components/cart/UpsellPromoToast.tsx
import { useEffect, useState } from "react";

type UpsellPromoProps = {
  open: boolean;
  onClose: () => void;
};

export default function UpsellPromoToast({ open, onClose }: UpsellPromoProps) {
  if (!open) return null;

  return (
    <div className="fixed bottom-8 right-8 z-50 bg-white rounded-2xl shadow-2xl px-6 py-4 flex flex-col items-center animate-bounce-in">
      <div className="font-bold text-lg text-green-700 mb-1">
        Profitez de –30 % sur le deuxieme article !
      </div>
      <div className="mb-2 text-sm text-gray-700">
        Ajoutez un produit pour bénéficier immédiatement de la promotion.
      </div>
      <div className="flex gap-3">
        <a
          href="/fr/products"
          className="px-4 py-2 rounded bg-black text-white font-bold text-sm hover:bg-green-700 transition"
        >
          Découvrir les produits
        </a>
        <button
          onClick={onClose}
          className="px-3 py-2 text-xs text-gray-500 hover:underline"
        >
          Non merci
        </button>
      </div>
    </div>
  );
}
