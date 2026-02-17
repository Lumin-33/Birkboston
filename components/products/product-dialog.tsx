"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/products";

interface ViewProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: {
    name: string;
    description: string | null;
    price: number;
    old_price: number;
    stock: number;
    image_url?: string | null;
  } | null;
}

export function ViewProductDialog({
  open,
  onOpenChange,
  product,
}: ViewProductDialogProps) {
  if (!product) return null;

  const getStatus = (stock: number) => {
    if (stock === 0) return "Épuisé";
    if (stock < 10) return "Stock faible";
    return "En stock";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product.name}</DialogTitle>
          <DialogDescription>Aperçu du produit</DialogDescription>
        </DialogHeader>

        {product.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-60 object-cover rounded-md mb-4"
          />
        )}

        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {product.description || "Aucune description"}
          </p>
          <p className="text-lg font-semibold">
            {product.old_price && (
              <s>{product.old_price.toFixed(2)} €</s>
            )}
            {product.price.toFixed(2)} €
          </p>
          <div className="flex items-center gap-2">
            <span className="text-sm">Stock : {product.stock}</span>
            <Badge variant={
              getStatus(product.stock) === "Épuisé"
                ? "destructive"
                : getStatus(product.stock) === "Stock faible"
                ? "outline"
                : "default"
            }>
              {getStatus(product.stock)}
            </Badge>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
