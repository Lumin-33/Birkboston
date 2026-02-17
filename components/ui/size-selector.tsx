"use client";

import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

type SizeInput = Array<string | number> | string | null | undefined;

interface SizeSelectorProps {
  /** Peut être un tableau, une chaîne CSV/JSON, un nombre, null… */
  sizes: SizeInput;
  defaultSize?: string | number;
  onChange?: (size: string) => void;
  className?: string;
}

/** Normalise n'importe quelle forme de "sizes" en string[] propre et dédoublonné */
function normalizeSizes(input: SizeInput): string[] {
  if (!input) return [];

  // Tableau -> strings nettoyées
  if (Array.isArray(input)) {
    return Array.from(
      new Set(
        input
          .map((v) => String(v).trim())
          .filter((s) => s.length > 0)
      )
    );
  }

  // Chaîne -> essaie JSON puis CSV
  if (typeof input === "string") {
    // JSON ?
    try {
      const maybe = JSON.parse(input);
      if (Array.isArray(maybe)) {
        return Array.from(
          new Set(
            maybe
              .map((v: any) => String(v).trim())
              .filter((s: string) => s.length > 0)
          )
        );
      }
    } catch {
      /* pas du JSON */
    }

    // CSV / séparateurs courants
    return Array.from(
      new Set(
        input
          .split(/[,;/|]/g)
          .map((s) => s.trim())
          .filter((s) => s.length > 0)
      )
    );
  }

  // Fallback – rien d’exploitable
  return [];
}

export function SizeSelector({
  sizes,
  defaultSize,
  onChange,
  className,
}: SizeSelectorProps) {
  const options = useMemo(() => normalizeSizes(sizes), [sizes]);

  // Sélection courante
  const [selectedSize, setSelectedSize] = useState<string>("");

  // (Re)calcule la sélection quand options/default changent
  useEffect(() => {
    const preferred =
      defaultSize !== undefined && defaultSize !== null
        ? String(defaultSize)
        : "";

    const next =
      (preferred && options.includes(preferred)) ? preferred :
      (options[0] ?? "");

    setSelectedSize(next);
    if (next && onChange) onChange(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(options), defaultSize]);

  // Si aucune taille valide → n'affiche rien
  if (options.length === 0) return null;

  const handleSizeChange = (size: string) => {
    setSelectedSize(size);
    onChange?.(size);
  };

  return (
    <div className={cn("flex flex-wrap gap-1", className)}>
      {options.map((size) => {
        const isSelected = size === selectedSize;
        return (
          <button
            key={size}
            type="button"
            onClick={() => handleSizeChange(size)}
            className={cn(
              "w-10 h-10 rounded-md font-medium border flex items-center justify-center transition-colors duration-200",
              isSelected
                ? "bg-black text-white border-black"
                : "border-gray-200 hover:border-gray-400 text-gray-800"
            )}
            aria-pressed={isSelected}
            aria-label={`Sélectionner la taille ${size}`}
          >
            {size}
          </button>
        );
      })}
    </div>
  );
}

export default SizeSelector;