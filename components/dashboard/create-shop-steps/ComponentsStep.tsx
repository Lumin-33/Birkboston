// components/dashboard/create-shop-steps/ComponentsStep.tsx
"use client";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/types/create-shop";

export function ComponentsStep({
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
  // État local synchronisé avec values.components
  const [selected, setSelected] = useState<string[]>(values.components || []);

  useEffect(() => {
    if (values.components && values.components.length > 0) {
      setSelected(values.components);
    }
  }, [values.components]);

  // Fallback si default_components vide
  const fallback = ["hero", "carousel", "grid", "testimonials", "footer"];
  const templateList = values.templateObj?.default_components || [];
  const all = templateList.length > 0 ? templateList : fallback;

  function toggle(comp: string) {
    setSelected((arr) =>
      arr.includes(comp) ? arr.filter((c) => c !== comp) : [...arr, comp]
    );
  }

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        onChange({ components: selected });
        onNext();
      }}
    >
      <div>
        <div className="flex justify-between mb-3">
          <h2 className="text-lg font-bold">Active les modules</h2>
          <Button variant="ghost" type="button" onClick={onPrev}>
            ← Précédent
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {all.map((comp) => (
            <label
              key={comp}
              className={`flex items-center gap-2 cursor-pointer rounded-xl p-2 border transition-all shadow-sm ${
                selected.includes(comp)
                  ? "bg-[#13C49B]/10 border-[#13C49B]"
                  : "border-gray-200"
              }`}
            >
              <input
                type="checkbox"
                checked={selected.includes(comp)}
                onChange={() => toggle(comp)}
                className="accent-[#13C49B]"
              />
              <span className="capitalize">{comp}</span>
            </label>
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
