// components/cart/PromoCodeInput.tsx
"use client";
import { useState } from "react";

type PromoCodeInputProps = {
  applyPromo: (code: string) => void;
  isLoading?: boolean;
  error?: string;
  appliedCode?: string | null;
};

export default function PromoCodeInput({
  applyPromo,
  isLoading,
  error,
  appliedCode,
}: PromoCodeInputProps) {
  const [code, setCode] = useState("");

  return (
    <div className="mt-6 mb-4 flex flex-col items-stretch gap-2">
      <label className="font-medium mb-1 text-sm" htmlFor="promo-code">
        Code promo
      </label>
      <div className="flex gap-2">
        <input
          id="promo-code"
          type="text"
          className="flex-1 border rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/40 transition"
          placeholder="Entrez votre code"
          value={code}
          onChange={e => setCode(e.target.value.toUpperCase())}
          disabled={!!appliedCode}
        />
        <button
          className="px-4 py-2 bg-black text-white rounded-xl font-bold disabled:opacity-50 transition"
          onClick={() => applyPromo(code)}
          disabled={!code || !!appliedCode || isLoading}
        >
          {appliedCode ? "Appliqué" : isLoading ? "..." : "Valider"}
        </button>
      </div>
      {error && <span className="text-red-600 text-xs">{error}</span>}
      {appliedCode && (
        <div className="text-green-600 text-xs">Code {appliedCode} appliqué !</div>
      )}
    </div>
  );
}
