"use client";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import gsap from "gsap";
import { useEffect, useRef } from "react";

export default function ProductSheet({
  open,
  onOpenChange,
  product,
  onEdit,
  onDelete,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  product: any;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open && ref.current) {
      gsap.fromTo(
        ref.current,
        { opacity: 0, x: 80 },
        { opacity: 1, x: 0, duration: 0.4, ease: "power2.out" }
      );
    }
  }, [open]);
  if (!product) return null;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="max-w-md w-full p-0">
        {/* Patch accessibilité A11Y : le titre obligatoire */}
        <SheetTitle>{product.name || "Détail produit"}</SheetTitle>
        <div ref={ref} className="p-8 w-full max-w-md mx-auto">
          <div className="mb-2 flex items-center gap-2">
            <span className="font-bold text-[#bfa46f] text-lg">{product.price}€</span>
            {product.price_flash > 0 && (
              <Badge className="bg-red-600 ml-2">Flash {product.price_flash}€</Badge>
            )}
            {product.old_price && (
              <s className="ml-2 text-gray-400">{product.old_price}€</s>
            )}
          </div>
          <div className="mb-1 text-gray-500">Marque : {product.brand}</div>
          <div className="mb-4 text-xs text-gray-400">Stock : {product.stock}</div>
          <div className="mb-6 text-sm">{product.description}</div>
          <div className="flex gap-2 mt-6">
            {onEdit && <Button onClick={onEdit}>Modifier</Button>}
            {onDelete && <Button variant="destructive" onClick={onDelete}>Supprimer</Button>}
            <Button variant="outline" onClick={() => onOpenChange(false)}>Fermer</Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
