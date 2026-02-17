"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import Image from "next/image";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export type ProductImageModalProps = {
  image: string;
  productName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ProductImageModal({
  image,
  productName,
  open,
  onOpenChange,
}: ProductImageModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
        <Dialog.Content className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0.6, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative w-full max-w-3xl max-h-[90vh] bg-white rounded-lg shadow-xl overflow-hidden"
          >
            <Dialog.Close className="absolute top-4 right-4 z-10 text-black hover:text-gray-700">
              <X className="h-6 w-6" />
            </Dialog.Close>

            <div className="w-full h-full relative aspect-[4/3] sm:aspect-video">
              <Image
                src={image}
                alt={`${productName} - Zoom`}
                fill
                className="object-contain bg-white"
                priority
              />
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}