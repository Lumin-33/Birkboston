"use client";
import { Badge } from "@/components/ui/badge";
import { memo } from "react";

// Ajoute la prop "carousel" pour la version swipe (sinon w-full)
export const ProductCard = memo(function ProductCard({
  product,
  onOpenSheet,
  carousel = false,
}: {
  product: any,
  onOpenSheet?: () => void,
  carousel?: boolean
}) {
  return (
    <div
      className={`
        group bg-white rounded-2xl border border-[#ede4d0]
        shadow-lg hover:shadow-2xl transition-shadow duration-300 cursor-pointer overflow-hidden flex flex-col
        ${carousel ? "w-[92vw] max-w-[320px] min-w-[220px] mx-auto sm:w-[240px] sm:max-w-[260px]" : "w-full"}
      `}
      style={{ aspectRatio: "4/3", minHeight: 0 }}
      onClick={onOpenSheet}
    >
      <div className="relative aspect-[4/3] bg-gray-100 flex items-center justify-center">
        {product.images?.[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            className="object-cover w-full h-full"
            draggable={false}
          />
        ) : (
          <span className="text-gray-400 text-xs">Aucune image</span>
        )}
        {product.price_flash > 0 && (
          <Badge className="absolute top-2 left-2 bg-red-600 text-white">
            Flash {product.price_flash}€
          </Badge>
        )}
      </div>
      <div className="flex-1 p-3 flex flex-col gap-0.5">
        <div className="font-semibold truncate text-base">{product.name}</div>
        <div className="text-xs text-gray-500 truncate">{product.brand || "Sans marque"}</div>
        <div className="flex items-center gap-2 mt-1">
          <span className="font-bold text-[#bfa46f] text-lg">{product.price}€</span>
          {product.old_price && (
            <s className="text-gray-400 text-xs">{product.old_price}€</s>
          )}
        </div>
        <div className="flex gap-2 mt-1">
          <Badge className="bg-gray-200 text-gray-600">
            {product.stock > 0 ? "En stock" : "Rupture"}
          </Badge>
          {!!product.sizes && (
            <Badge className="bg-blue-100 text-blue-600">{product.sizes}</Badge>
          )}
        </div>
      </div>
    </div>
  );
});
