"use client";
import { useState, useEffect } from "react";
import ShopLogo from "@/components/ui/ShopLogo";
import { gsap } from "gsap";


// --- Filtre boutiques avec chips/logo + GSAP ---
export default function ShopFilter({ shops, activeShop, onSelect }: {
  shops: any[];
  activeShop: string;
  onSelect: (id: string) => void;
}) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    gsap.fromTo(
      ".shop-chip-selected",
      { scale: 1.08, boxShadow: "0 0 0 0 #00c29244" },
      { scale: 1, boxShadow: "0 4px 20px 0 #00c29222", duration: 0.4, ease: "power2.out" }
    );
  }, [activeShop]);

  if (isMobile) {
    return (
      <select
        className="rounded-full border border-[#c2eedb] px-4 py-2 text-[#008060] font-semibold bg-white/80 mb-1"
        value={activeShop}
        onChange={e => onSelect(e.target.value)}
      >
        <option value="all">Toutes les boutiques</option>
        {shops.map(shop => (
          <option key={shop.id} value={shop.id}>
            {shop.name}
          </option>
        ))}
      </select>
    );
  }

  return (
    <div className="flex flex-wrap gap-3 my-4">
      <button
        type="button"
        onClick={() => onSelect("all")}
        className={`shop-chip ${activeShop === "all" ? "shop-chip-selected" : ""}`}
      >
        <span className="flex items-center gap-2">
          <span className="rounded-full bg-[#00c292]/80 p-1">
            <svg width={20} height={20} fill="#fff"><circle cx={10} cy={10} r={10} /></svg>
          </span>
          <span className="font-semibold">Toutes les boutiques</span>
        </span>
      </button>
      {shops.map(shop => (
        <button
          key={shop.id}
          type="button"
          onClick={() => onSelect(shop.id)}
          className={`shop-chip flex items-center ${activeShop === shop.id ? "shop-chip-selected" : ""}`}
        >
          <ShopLogo shop={shop} size={22} />
          <span className="ml-2">{shop.name}</span>
        </button>
      ))}
      <style jsx>{`
        .shop-chip {
          padding: 0.5em 1.2em;
          background: #fff;
          border: 1.5px solid #c2eedb;
          color: #008060;
          border-radius: 100px;
          font-weight: 600;
          font-size: 1em;
          cursor: pointer;
          transition: box-shadow .19s, background .2s, color .2s;
        }
        .shop-chip-selected {
          background: linear-gradient(90deg,#00c292 60%,#c2eedb 100%);
          color: #fff;
          border: 1.5px solid #00c292;
          box-shadow: 0 8px 32px 0 #00c29233;
        }
      `}</style>
    </div>
  );
}
