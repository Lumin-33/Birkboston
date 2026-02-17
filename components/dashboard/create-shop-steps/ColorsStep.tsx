// components/dashboard/create-shop-steps/ColorsStep.tsx
"use client";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";

type FormState = {
  colors: Record<string, string>;
  templateObj: { default_colors?: Record<string, string> };
};

export function ColorsStep({
  values,
  onChange,
  onNext,
  onPrev,
}: {
  values: FormState;
  onChange: (v: Partial<FormState>) => void;
  onNext: () => void;
  onPrev: () => void;
}) {
  // État local synchronisé avec values.colors
  const [colors, setColors] = useState<Record<string, string>>(values.colors || {});

  useEffect(() => {
    if (values.colors && Object.keys(values.colors).length > 0) {
      setColors(values.colors);
    }
  }, [values.colors]);

  // Fallback au cas où default_colors serait vide
  const fallbackColors: Record<string, string> = {
    primary: "#232526",
    secondary: "#d4af37",
  };

  const templateColors = values.templateObj?.default_colors || {};
  // on sait maintenant que colorMap est un Record<string, string>
  const colorMap: Record<string, string> =
    Object.keys(templateColors).length > 0 ? templateColors : fallbackColors;

  const colorKeys = Object.keys(colorMap);

  function handleColorChange(key: string, val: string) {
    const next = { ...colors, [key]: val };
    setColors(next);
    onChange({ colors: next });
  }

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        onNext();
      }}
    >
      <div>
        <div className="flex justify-between mb-3">
          <h2 className="text-lg font-bold">Personnalise les couleurs</h2>
          <Button variant="ghost" type="button" onClick={onPrev}>
            ← Précédent
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {colorKeys.map((key) => (
            <div key={key} className="flex flex-col items-start">
              <label className="mb-1 capitalize">{key}</label>
              <input
                type="color"
                value={colors[key] ?? colorMap[key]}
                onChange={(e) => handleColorChange(key, e.target.value)}
                className="w-12 h-10 p-0 border-0 rounded"
              />
              <span className="text-xs text-gray-400 mt-1">
                {colors[key] ?? colorMap[key]}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex gap-2 justify-end">
        <Button type="button" onClick={onPrev} variant="outline">
          Précédent
        </Button>
        <Button type="submit">Suivant</Button>
      </div>
    </form>
  );
}
