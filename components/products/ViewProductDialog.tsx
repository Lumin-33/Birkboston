"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import type { Product } from "@/types/supabase.types";
import { formatPrice } from "@/lib/products";

interface ViewProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
}

export function ViewProductDialog({
  open,
  onOpenChange,
  product,
}: ViewProductDialogProps) {
  if (!product) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Détail du produit</DialogTitle>
          <DialogDescription>
            Aperçu du produit sélectionné
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {product.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.image_url}
              alt={product.name}
              className="w-full h-auto rounded-md border"
            />
          )}

          <div>
            <p className="text-sm text-muted-foreground">Nom :</p>
            <p className="text-lg font-medium">{product.name}</p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground">Description :</p>
            <p>{product.description}</p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Prix :</p>
              <p className="text-lg font-semibold">
                <s>{formatPrice(product.old_price)}</s>
                {Number(product.price).toFixed(2)} €
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Stock :</p>
              <p className="text-lg font-semibold">{product.stock}</p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
