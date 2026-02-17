//components/dashboard/products/ProductAddModal.tsx
"use client";
import { Dialog, DialogContent, DialogClose } from "@/components/ui/dialog";
import ProductUploaderPremium from "@/components/dashboard/products/ProductUploaderPremium";
import { motion, AnimatePresence } from "framer-motion";

export type ProductAddModalProps = {
  open: boolean;
  onClose: () => void;
  onSuccess?: (updatedProduct?: any) => void;
  initialData?: any | null;
};

export default function ProductAddModal({
  open,
  onClose,
  onSuccess,
  initialData,
}: ProductAddModalProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <AnimatePresence>
        {open && (
          <DialogContent
            title={initialData ? "Modifier le produit" : "Ajouter un produit"}
            className="overflow-visible p-0 border-none shadow-2xl bg-transparent max-w-6xl w-full"
            style={{
              maxWidth: "1100px",
              minWidth: "80vw",
              minHeight: "80vh",
              background: "none",
              padding: 0,
              boxShadow: "0 8px 36px 0 rgba(0,0,0,.13)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <motion.div
              initial={{ x: 80, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 80, opacity: 0 }}
              transition={{ duration: 0.32, ease: [0.33, 1, 0.68, 1] }}
              className="flex flex-col xl:flex-row w-full h-full bg-white/90 rounded-2xl relative shadow-2xl"
              style={{
                minHeight: "70vh",
                minWidth: "900px",
                padding: 0,
                overflow: "hidden",
              }}
            >
              <ProductUploaderPremium
                onSuccess={onSuccess}
                onClose={onClose}
                initialData={initialData}
              />
              <DialogClose asChild>
                <button
                  className="absolute top-4 right-4 text-2xl text-[#00c292] bg-white bg-opacity-70 rounded-full w-10 h-10 flex items-center justify-center hover:bg-[#00c292] hover:text-white shadow transition-all z-20"
                  type="button"
                >
                  ×
                </button>
              </DialogClose>
            </motion.div>
          </DialogContent>
        )}
      </AnimatePresence>
    </Dialog>
  );
}
