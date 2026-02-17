"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ProductForm } from "./product-form";

interface ProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initialData?: any;
  onSubmit: (data: any) => void;
}

/**
 * Dialog modal pour le formulaire de produit
 */
export function ProductDialog({
  open,
  onOpenChange,
  mode,
  initialData,
  onSubmit,
}: ProductDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Ajouter un produit" : "Modifier le produit"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Créez un nouveau produit en remplissant le formulaire ci-dessous."
              : "Modifiez les informations du produit existant."}
          </DialogDescription>
        </DialogHeader>
        <ProductForm
          mode={mode}
          initialData={initialData}
          onSubmit={(data) => {
            onSubmit(data);
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}