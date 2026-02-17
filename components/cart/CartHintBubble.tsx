//components/cart/CartHintBubble.tsx
"use client";

import { useEffect, useState } from "react";
import { ShoppingCart } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function CartHintBubble() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timeout = setTimeout(() => setVisible(false), 4000);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="fixed top-4 right-4 z-50 bg-white shadow-lg border px-4 py-3 rounded-lg flex items-center gap-2 text-sm text-gray-700"
        >
          <ShoppingCart className="w-4 h-4 text-gray-500" />
          Cliquez ici pour voir votre panier
        </motion.div>
      )}
    </AnimatePresence>
  );
}