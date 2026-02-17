'use client';

import { useEffect } from "react";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Portal from "@/components/templates/BirkBoston/section/Protal"; // 👈 ton Portal existant

type ProductModalProps = {
    open: boolean;
    onClose: () => void;
    title?: string;
    children?: React.ReactNode;
};

export default function ProductModal({ open, onClose, title, children }: ProductModalProps) {
    // 👉 Fermer automatiquement si le CartDrawer s'ouvre
    useEffect(() => {
        const handleCartOpen = () => {
            if (open) onClose();
        };
        window.addEventListener("cart:open", handleCartOpen as EventListener);
        return () => window.removeEventListener("cart:open", handleCartOpen as EventListener);
    }, [open, onClose]);

    return (
        <Portal>
            <AnimatePresence>
                {open && (
                    <motion.div
                        className="fixed inset-0 z-[2000] flex items-end md:items-center justify-center bg-black/10"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                    >
                        {/* Contenu du modal */}
                        <motion.div
                            className="relative bg-white rounded-t-2xl md:rounded-xl shadow-xl w-[100%] md:w-[80%] overflow-y-scroll h-[80%] md:mx-4 p-2 md:p-6"
                            initial={{ scale: 0.95, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.95, opacity: 0, y: 20 }}
                            transition={{ duration: 0.25, ease: "easeOut" }}
                        >
                            {/* Bouton fermer */}
                            <button
                                onClick={onClose}
                                className="absolute top-3 right-3 text-gray-500 hover:text-black"
                                aria-label="Fermer"
                            >
                                <X className="h-5 w-5" />
                            </button>

                            {title && (
                                <h2 className="text-lg font-semibold mb-4 pr-6">{title}</h2>
                            )}

                            <div>{children}</div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </Portal>
    );
}
