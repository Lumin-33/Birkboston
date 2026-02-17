// components/dashboard/create-shop-steps/TemplateStep.tsx
"use client";

import { useEffect, useState, useRef } from "react";
import gsap from "gsap";
import TemplatePreview from "@/components/templates/TemplatePreview";
import { Button } from "@/components/ui/button";

export function TemplateStep({
  selectedSlug,
  onSelect,
  onNext,
  onPrev,
  isAdmin = false,
}: {
  selectedSlug: string;
  onSelect: (slug: string, tpl: {
    slug: string;
    name: string;
    preview: string;
    preview_mobile: string;
    default_colors: Record<string, string>;
    default_components: string[];
  }) => void;
  onNext: () => void;
  onPrev: () => void;
  isAdmin?: boolean;
}) {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const cardsRef = useRef<HTMLDivElement[]>([]);

  useEffect(() => {
    fetch("/api/dashboard/available-templates")
      .then((r) => r.json())
      .then((data) => setTemplates(data.templates || []))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (loading || !templates.length) return;
    gsap.fromTo(
      cardsRef.current,
      { opacity: 0, y: 30 },
      {
        opacity: 1,
        y: 0,
        stagger: 0.09,
        duration: 0.6,
        ease: "power2.out",
      }
    );
  }, [loading, templates.length]);

  return (
    <div className="space-y-8">
      <div>
        <div className="flex justify-between mb-3">
          <h2 className="text-lg font-bold">Choisis un template</h2>
          <Button variant="ghost" type="button" onClick={onPrev}>
            ← Précédent
          </Button>
        </div>
        {loading ? (
          <div>Chargement des templates…</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {templates.map((tpl, i) => (
              <TemplatePreview
                key={tpl.slug}
                template={tpl}
                selected={tpl.slug === selectedSlug}
                onSelect={(slug) => onSelect(slug, tpl)}
                editable={isAdmin}
                ref={(el) => {
                  if (el) cardsRef.current[i] = el;
                }}
                className="cursor-pointer"
                style={{ marginBottom: 12, maxWidth: 350 }}
              />
            ))}
          </div>
        )}
      </div>
      <div className="flex gap-2 justify-end">
        <Button type="button" onClick={onPrev} variant="outline">
          Précédent
        </Button>
        <Button type="button" onClick={onNext} disabled={!selectedSlug}>
          Suivant
        </Button>
      </div>
    </div>
  );
}
