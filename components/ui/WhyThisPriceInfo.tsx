//components/ui/WhyThisPriceInfo.tsx
"use client";
import { useState } from "react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"; // adapte le chemin si besoin

export function WhyThisPriceInfo() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <span
          className="ml-2 cursor-pointer text-[#bfa046] underline text-xs hover:text-[#a6883b] transition"
          title="Pourquoi ce prix ?"
        >
          Pourquoi ce prix ?
        </span>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Pourquoi ce prix ?</DialogTitle>
        <DialogDescription>
          Nous négocions pour vous des pièces de luxe à prix exceptionnels grâce à des <b>partenariats confidentiels</b>, du <b>surstock fournisseur</b> ou des <b>ventes privées</b> réservées à nos membres. Quantités ultra limitées, profitez-en avant la fin de l’offre !
        </DialogDescription>
      </DialogContent>
    </Dialog>
  );
}
