"use client";

import { useState, useEffect, useRef } from "react";
import gsap from "gsap";
import FourInstallmentsInfoModal from "@/components/FourInstallmentsInfoModal";

type FourInstallmentsProps = {
  price: number;
  showInfoLink?: boolean;
};

export default function FourInstallments({ price, showInfoLink = false }: FourInstallmentsProps) {
  const ref = useRef<HTMLDivElement>(null);
  const goldRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (ref.current) {
      gsap.fromTo(
        ref.current,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" }
      );
    }
    // Halo gold effet d’entrée sur le montant
    if (goldRef.current) {
      gsap.fromTo(
        goldRef.current,
        { boxShadow: "0 0 0px 0 #f9eab1" },
        {
          boxShadow: "0 0 16px 3px #ffe066",
          duration: 0.8,
          yoyo: true,
          repeat: 1,
          ease: "power1.inOut",
        }
      );
    }
  }, []);

  // Animation pulse GSAP au hover (sur le montant)
  const handleMouseEnter = () => {
    if (goldRef.current) {
      gsap.to(goldRef.current, {
        scale: 1.13,
        boxShadow: "0 0 28px 4px #ffe066",
        color: "#e5c76a",
        duration: 0.18,
        ease: "power2.out",
      });
    }
  };

  const handleMouseLeave = () => {
    if (goldRef.current) {
      gsap.to(goldRef.current, {
        scale: 1,
        boxShadow: "0 0 0px 0 #ffe066",
        color: "#bfa46f",
        duration: 0.25,
        ease: "power2.out",
      });
    }
  };

  if (!price || price < 100) return null;

  const monthly = (price / 4).toFixed(2);

  return (
    <>
      <div
        ref={ref}
        className="mt-4 mb-3 p-4 rounded-xl bg-[#fefbf3] border border-[#e2d6b3] shadow-inner text-center"
      >
        <div className="text-[15px] sm:text-base font-semibold text-[#232526] leading-snug">
          ou{" "}
          <span
            ref={goldRef}
            className="inline-block text-[#bfa46f] font-extrabold text-lg transition-all"
            style={{ boxShadow: "0 0 0px 0 #ffe066", borderRadius: 8, cursor: "pointer" }}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            {monthly} €
          </span>{" "}
          × 4 fois sans frais
        </div>
        <div className="text-xs text-neutral-500 mt-1">
          Sans intérêt, sans engagement. <b>Disponible avec PayPal</b>
          {showInfoLink && (
            <button
              className="ml-2 text-xs text-[#bfa46f] font-bold underline underline-offset-2 hover:text-[#9b873e] transition"
              onClick={() => setOpen(true)}
              type="button"
            >
              + d’infos
            </button>
          )}
        </div>
      </div>
      {showInfoLink && (
        <FourInstallmentsInfoModal open={open} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
