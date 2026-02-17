"use client";
import { useEffect, useState } from "react";

export function FlashSaleTimer({ endsAt, showLabel = false }: { endsAt: string | null, showLabel?: boolean }) {
  const [remaining, setRemaining] = useState("");

  useEffect(() => {
    if (!endsAt) return;

    function update() {
      const end = new Date(endsAt as string).getTime();
      const now = Date.now();
      const diff = Math.max(0, end - now);

      if (diff <= 0) {
        setRemaining("Vente flash terminée");
        return;
      }

      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);

      setRemaining(
        `${showLabel ? "Fin dans : " : ""}${h.toString().padStart(2, "0")}h ${m
          .toString()
          .padStart(2, "0")}m ${s.toString().padStart(2, "0")}s`
      );
    }

    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [endsAt, showLabel]);

  if (!endsAt) return null;

  // Classe gold sobre
  return (
    <div className="inline-block bg-[#fffbea] text-[#bfa46f] font-bold rounded px-3 py-1 text-xs mb-2 shadow border border-[#ffe066]">
      {remaining}
    </div>
  );
}
