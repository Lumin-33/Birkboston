//components/FourInstallmentsInfoModal.tsx
"use client";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";

export default function FourInstallmentsInfoModal({ open, onClose }: { open: boolean, onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] bg-black/30 flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: "spring", duration: 0.19 }}
            className="bg-white rounded-2xl max-w-sm w-full p-6 m-4 shadow-2xl flex flex-col items-center"
            onClick={(e: { stopPropagation: () => any; }) => e.stopPropagation()}
          >
            <h2 className="font-bold text-lg mb-2 text-[#bfa46f]">Le paiement en 4x, c’est simple</h2>
            <ul className="text-sm text-gray-700 mb-3 list-disc list-inside text-left">
              <li>Répartissez votre paiement en 4 échéances identiques.</li>
              <li>Pas de frais cachés, pas d’intérêts.</li>
              <li>Disponible dès 100 € d’achat.</li>
              <li>Simple : choisissez PayPal à l’étape paiement.</li>
              <li>Vos achats sont protégés par PayPal.</li>
            </ul>
            <Button onClick={onClose} className="mt-1 w-full bg-[#bfa46f] text-black font-bold rounded-xl">
              Fermer
            </Button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
