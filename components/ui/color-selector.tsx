"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface ColorVariant {
  name: string;
  image?: string;
}

interface ColorSelectorProps {
  colors: (string | ColorVariant)[];
  defaultColor?: string;
  onChange?: (colorName: string) => void;
  className?: string;
}

export function ColorSelector({
  colors,
  defaultColor,
  onChange,
  className,
}: ColorSelectorProps) {
  const getInitialColor = () => {
    if (defaultColor) return defaultColor;
    if (!colors || colors.length === 0) return "";
    const first = colors[0];
    return typeof first === "string" ? first : first.name;
  };

  const [selectedColor, setSelectedColor] = useState(getInitialColor());

  const handleColorChange = (colorName: string) => {
    setSelectedColor(colorName);
    onChange?.(colorName);
  };

  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      {colors.map((c, index) => {
        const name = typeof c === "string" ? c : c.name;
        const image = typeof c === "string" ? null : c.image;
        const isSelected = name === selectedColor;

        // Map color names to CSS colors (fallback if no image)
        const colorMap: Record<string, string> = {
          "Black": "#000000",
          "Brown": "#8B4513",
          "Navy": "#000080",
          "Charcoal": "#36454F",
          "Ivory": "#FFFFF0",
          "Silver": "#C0C0C0",
          "Gold": "#FFD700",
        };

        const bgColor = colorMap[name] || "#e5e7eb";

        return (
          <button
            key={`${name}-${index}`}
            onClick={() => handleColorChange(name)}
            className={cn(
              "relative h-10 w-10 rounded-full border overflow-hidden transition-all",
              isSelected
                ? "border-2 border-primary ring-2 ring-primary/10"
                : "border-muted hover:border-primary"
            )}
            style={!image ? { backgroundColor: bgColor } : {}}
            aria-label={`Select ${name} color`}
          >
            {image ? (
              <img
                src={image}
                alt={name}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="sr-only">{name}</span>
            )}

            {isSelected && (
              <span className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground shadow-sm">
                ✓
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}