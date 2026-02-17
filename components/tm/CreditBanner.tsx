"use client";
import { useEffect, useState } from "react";

export default function CreditBanner() {
  const [amount, setAmount] = useState<number | null>(null);
  const [currency, setCurrency] = useState("EUR");

  useEffect(() => {
    const c = document.cookie.split("; ").find(x => x.startsWith("tm_credit="))?.split("=")[1];
    if (!c) return;
    try {
      const obj = JSON.parse(atob(c.replaceAll("-", "+").replaceAll("_", "/")));
      if (obj?.amount) {
        setAmount(Number(obj.amount));
        setCurrency(String(obj.currency || "EUR").toUpperCase());
        // on le met aussi en localStorage pour le checkout si jamais
        localStorage.setItem("tm_credit", JSON.stringify(obj));
      }
    } catch {}
  }, []);

  if (!amount) return null;
  return (
    <div className="w-full bg-emerald-600 text-white text-sm py-2 text-center">
      Un crédit de <strong>{amount.toFixed(2)} {currency}</strong> est disponible sur votre compte.
      Ajoutez des billets au panier puis validez : le montant sera déduit automatiquement.
    </div>
  );
}
