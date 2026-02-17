//components/cart/AddToCartModal.tsx
"use client";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import FourInstallments from "../products/FourInstallments";
import AvisClientStickyToast from "../home/AvisClientStickyToast";

type AddToCartModalProps = {
  open: boolean;
  onClose: () => void;
  product: {
    name: string;
    image: string;
    price: number | string;
    category?: string;
  } | null;
  goToCheckoutHref: string;
  locale: string;
};

export default function AddToCartModal({
  open,
  onClose,
  product,
  goToCheckoutHref,
  locale,
}: AddToCartModalProps) {
  const router = useRouter();
  if (!product) return null;
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] bg-black/30 flex items-center justify-center p-0 sm:p-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 1, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1, opacity: 0 }}
            transition={{ type: "spring", duration: 0.21 }}
            // ⚡️ Ici la magie: pleine page en mobile, centré en desktop
            className={`
              bg-white shadow-2xl relative w-full h-full
              flex flex-col justify-center items-center
              rounded-none
              sm:rounded-2xl sm:max-w-md sm:h-auto sm:mx-4 sm:p-8 p-0
            `}
            onClick={(e: { stopPropagation: () => any; }) => e.stopPropagation()}
          >
            <button
              className="absolute top-5 right-6 text-gray-400 hover:text-gray-700 text-2xl"
              onClick={onClose}
              aria-label="Fermer"
              style={{ zIndex: 1 }}
            >×</button>
            <div className="flex-1 flex flex-col justify-center items-center w-full p-6 sm:p-0">
              <h3 className="text-xl font-semibold mb-6 text-center">Cet article a bien été ajouté à votre panier</h3>
              <div className="flex flex-row items-center gap-4 mb-7">
                <div className="w-20 h-20 relative rounded-xl overflow-hidden border">
                  {product.image ? (
                    <Image src={product.image} alt={product.name} fill className="object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gray-100" />
                  )}
                </div>
                <div>
                  <div className="font-bold">{product.name}</div>
                  {product.category && (
                    <div className="text-gray-500 text-sm">{product.category}</div>
                  )}
                  <div className="font-semibold text-lg mt-1">
                    {typeof product.price === "number"
                      ? product.price.toLocaleString("fr-FR", { minimumFractionDigits: 2 })
                      : product.price} €
  
                  </div>
                  <div className="fixed bottom-0 left-0 w-full
                    px-4 pb-3
                    sm:static sm:pb-0 sm:px-0
                    z-30
                    bg-white/90
                    shadow-[0_-3px_16px_-2px_rgba(191,164,111,0.11)]">
                  <FourInstallments price={typeof product.price === "number" ? product.price : parseFloat(product.price)} showInfoLink />
                    </div>
                </div>
              </div>
              <div className="flex flex-col gap-3 w-full">
                <Button asChild className="w-full bg-black hover:bg-gray-900 text-white font-bold text-base rounded-xl py-3 transition">
                  <Link href={goToCheckoutHref}>Finaliser la commande</Link>
                </Button>
                <Button
                  variant="outline"
                  className="w-full font-bold rounded-xl py-3"
                  onClick={() => {
                    onClose();
                    router.push(`/${locale}/products`);
                  }}
                >
                  Continuer mes achats
                </Button>
              </div>
            </div>
             {/* === STICKY AVIS MOBILE ONLY === */}
            <AvisClientStickyToast />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
