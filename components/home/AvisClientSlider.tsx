"use client";

import { useState, useEffect, useRef } from "react";
import { Star } from "lucide-react";
import { motion, AnimatePresence, circIn, backOut } from "framer-motion";

const AVIS = [
  {
    name: "Sophie B.",
    quote: "Livraison ultra rapide et sac parfait, je recommande à 100% !",
    image: "/avis/sophie.jpeg",
  },
  {
    name: "Lucas M.",
    quote: "Service client réactif et pièces uniques, je suis fan du concept.",
    image: "/avis/lucas.jpeg",
  },
  {
    name: "Amina K.",
    quote: "Paiement en 4x, prix imbattables, et le colis sent bon le luxe.",
    image: "/avis/amina.jpeg",
  },
  {
    name: "Cédric G.",
    quote: "La qualité des produits est incroyable, je n’ai jamais vu ça ailleurs.",
    image: "/avis/cedric.jpeg",
  },
  {
    name: "Fatou D.",
    quote: "Mon nouveau sac a fait sensation au bureau, merci Freshmode !",
    image: "/avis/fatou.jpeg",
  },
];

export default function AvisClientSlider({ cta }: { cta?: React.ReactNode }) {
  const [index, setIndex] = useState(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    timeoutRef.current = setTimeout(
      () => setIndex((prev) => (prev + 1) % AVIS.length),
      4400
    );
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [index]);

  const variants = {
    initial: { opacity: 0, y: 32, scale: 0.97 },
    animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: backOut } },
    exit: { opacity: 0, y: -28, scale: 0.95, transition: { duration: 0.4, ease: circIn } },
  } as const;

  const { name, quote, image } = AVIS[index];

  return (
    <div className="mx-auto w-full max-w-lg rounded-xl bg-white/80 backdrop-blur-[3px] border border-[#f1e4c5] shadow-2xl flex flex-col items-center px-6 py-9 transition-all duration-500 relative">
      {/* 5 étoiles */}
      <div className="flex items-center gap-1 mb-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            size={22}
            className="text-[#c7a86a] fill-[#c7a86a] drop-shadow-[0_2px_8px_rgba(220,200,90,0.13)]"
          />
        ))}
      </div>
      {/* AVATAR XXL */}
      {image && (
        <div className="mb-4">
          <img
            src={image}
            alt={name}
            className="w-24 h-24 object-cover rounded-full border-4 border-[#c7a86a] shadow-lg"
            style={{ background: "#f7e7c1" }}
          />
        </div>
      )}
      {/* Slider avis (animé) */}
      <div className="relative min-h-[84px] w-full">
        <AnimatePresence mode="wait">
          <motion.p
            key={quote}
            variants={variants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="italic text-neutral-800 text-lg mb-2 font-medium text-center"
          >
            “{quote}”
          </motion.p>
        </AnimatePresence>
      </div>
      {/* Signature */}
      <div className="text-xs text-[#a2854b] uppercase tracking-wide font-semibold mb-2">
        {name}
      </div>
      {/* Bullets de navigation */}
      <div className="flex gap-2 mt-1">
        {AVIS.map((_, i) => (
          <button
            key={i}
            aria-label={`Avis ${i + 1}`}
            onClick={() => setIndex(i)}
            className={`h-2 w-2 rounded-full ring-1 ring-[#d1c08a] transition-all duration-300 ${index === i ? "bg-[#c7a86a]" : "bg-[#f4ead2]"
              }`}
          />
        ))}
      </div>
      {/* CTA sous les avis */}
      {cta && <div className="mt-4 w-full flex justify-center">{cta}</div>}
      {/* Effet doré en fond */}
      <div className="pointer-events-none absolute -z-10 inset-0 blur-[36px] opacity-60 bg-gradient-to-br from-[#fff7e1] via-[#e7ca91]/60 to-[#f6e7c0]" />
    </div>
  );
}
