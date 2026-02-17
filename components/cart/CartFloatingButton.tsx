"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCheckout } from "@/components/checkout/checkout-provider";
import { motion, AnimatePresence } from "framer-motion";
import { useIsMobile } from "@/hooks/use-is-mobile"; // ✅

export function CartFloatingButton({ locale = "fr" }: { locale?: string }) {
  const { cart } = useCheckout();
  const isMobile = useIsMobile(); // ✅
  const count = cart.reduce((total, item) => total + item.quantity, 0);

  if (!isMobile || count === 0) return null; // ✅ n’affiche que sur mobile

  return (
    <Link href={`/${locale}/cart`}>
      <Button
        variant="default"
        size="icon"
        className={cn(
          "fixed bottom-6 right-6 z-50 rounded-full shadow-lg bg-black text-white hover:bg-primary hover:text-white transition-all",
          "w-14 h-14 flex items-center justify-center"
        )}
      >
        <div className="relative">
          <ShoppingCart className="w-6 h-6" />
          <AnimatePresence>
            <motion.span
              key="badge"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              className="absolute -top-2 -right-2 bg-red-600 text-white text-xs font-bold min-w-[1.25rem] h-5 rounded-full flex items-center justify-center leading-none px-1"
            >
              {count}
            </motion.span>
          </AnimatePresence>
        </div>
      </Button>
    </Link>
  );
}