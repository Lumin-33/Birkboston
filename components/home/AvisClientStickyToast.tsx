"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Star } from "lucide-react";
import { useCurrentShop } from "@/components/providers/shop-provider";


type Avis = { name: string; quote: string; image: string };

const BIRK_AVIS: Avis[] = [
  {
    name: "AMINA K.",
    quote: "Mules Solena Paris sublimes : confort immédiat, finitions premium.",
    image: "/avis/amina.jpeg",
  },
  {
    name: "SOPHIE B.",
    quote: "Livraison rapide, je porte mes Solena tous les jours. Taille fidèle.",
    image: "/avis/sophie.jpeg",
  },
  {
    name: "LUCAS M.",
    quote: "Cuir souple et semelle moelleuse : parfait pour la saison.",
    image: "/avis/lucas.jpeg",
  },
  {
    name: "CÉDRIC G.",
    quote: "J’ai pris le lot de 2, super deal — deux couleurs pour alterner.",
    image: "/avis/cedric.jpeg",
  },
  {
    name: "FATOU D.",
    quote: "Look minimal chic, très confortable. Je recommande Solena Paris !",
    image: "/avis/fatou.jpeg",
  },
];

const FRESHMODE_AVIS: Avis[] = [
  {
    name: "MARINE L.",
    quote: "Boston authentiques, confort anatomique et maintien parfait.",
    image: "/avis/boston-suede1.jpeg",
  },
  {
    name: "THOMAS P.",
    quote: "Coloris Suede Taupe magnifique, reçu en 48h, taille nickel.",
    image: "/avis/boston-suede2.jpeg",
  },
  {
    name: "EMMA D.",
    quote: "Je les garde toute la journée, aucun point de pression. Indémodables.",
    image: "/avis/boston-suede3.jpeg",
  },
  {
    name: "JULIEN G.",
    quote: "Deux paires prises en lot : prix imbattable, super transaction.",
    image: "/avis/boston-suede4.jpeg",
  },
  {
    name: "SARAH C.",
    quote: "Must-have de la saison, qualité Birkenstock au rendez-vous.",
    image: "/avis/boston-suede5.jpeg",
  },
];

export default function AvisClientStickyToast() {
  const shop = useCurrentShop();

  // détecte la “marque” à afficher
  // détecte la “marque” à afficher
  const brand: "freshmode" | "birk" | "default" = useMemo(() => {
    // élargit le type localement pour éviter l'erreur TS
    const s = (shop ?? {}) as {
      slug?: string;
      template?: string | null;
      theme_config?: { template?: string | null } | null;
    };

    const slug = (s.slug ?? "").toLowerCase();
    const tpl = String(s.theme_config?.template ?? s.template ?? "").toLowerCase();

    if (slug.includes("freshmode")) return "freshmode";
    if (typeof window !== "undefined" && window.location.hostname.includes("freshmode.fr"))
      return "freshmode";
    if (tpl === "birkboston" || slug.includes("boston")) return "birk";
    return "default";
  }, [shop]);

  const DATA = brand === "freshmode" ? FRESHMODE_AVIS : brand === "birk" ? BIRK_AVIS : FRESHMODE_AVIS;

  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false); // Start invisible to avoid server/client mismatch

  // Initialisation au montage pour éviter les erreurs d'hydratation (Math.random())
  useEffect(() => {
    setIndex(Math.floor(Math.random() * DATA.length));
    setVisible(true);
  }, [brand]);

  useEffect(() => {
    setVisible(true);
    const timeout = setTimeout(() => setVisible(false), 4500);
    return () => clearTimeout(timeout);
  }, [index]);

  const nextAvis = () => {
    setIndex(Math.floor(Math.random() * DATA.length));
    setVisible(true);
  };

  const avis = DATA[index];

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ duration: 0.42, ease: "backOut" }}
          className="fixed bottom-5 left-0 w-full flex justify-center z-[110] pointer-events-none md:hidden"
        >
          <div
            className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-2xl shadow-2xl bg-white/95 border border-[#eedeb8] max-w-xs w-full mx-auto"
            style={{ boxShadow: "0 6px 28px -4px rgba(191,168,106,0.13)" }}
          >
            <img
              src={avis.image}
              alt={avis.name}
              className="w-12 h-12 rounded-full object-cover border-2 border-[#c7a86a] shadow"
              style={{ background: "#f7e7c1" }}
            />
            <div className="flex-1">
              <div className="flex items-center gap-0.5 mb-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={14} className="text-[#c7a86a] fill-[#c7a86a]" />
                ))}
              </div>
              <div className="text-[15px] font-medium text-[#232526] leading-snug" style={{ lineHeight: "1.2" }}>
                <span className="italic">“{avis.quote}”</span>
              </div>
              <div className="text-[12px] uppercase text-[#bfa46f] font-semibold tracking-wide mt-1">
                {avis.name}
              </div>
            </div>
            <button
              className="ml-2 text-[#bfa46f] text-xl font-bold opacity-70 hover:opacity-100"
              onClick={() => {
                setVisible(false);
                setTimeout(nextAvis, 4000);
              }}
              tabIndex={-1}
              aria-label="Fermer"
            >
              ×
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}