'use client';

import { useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { SortableSection } from "./sortable-section";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type SectionType = 'banner' | 'featuredProducts' | 'testimonials' | 'textImage';

type Section = {
  id: string;
  type: SectionType;
  title: string;
  template: Record<string, unknown>; // tu peux affiner ça plus tard
};

interface PageBuilderProps {
  initialSections?: Section[];
  onSave: (sections: Section[]) => void;
}

const sectionTypes: Record<SectionType, Omit<Section, 'id'>> = {
  banner: {
    type: "banner",
    title: "Bannière",
    template: {
      title: "Titre de la bannière",
      subtitle: "Sous-titre de la bannière",
      buttonText: "Bouton d'action",
      buttonLink: "#",
      backgroundImage: "https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg",
    },
  },
  featuredProducts: {
    type: "featuredProducts",
    title: "Produits en vedette",
    template: {
      title: "Nos produits populaires",
      productIds: [],
    },
  },
  testimonials: {
    type: "testimonials",
    title: "Témoignages",
    template: {
      title: "Ce que disent nos clients",
      items: [
        {
          name: "Jean Dupont",
          text: "Excellent service, je recommande !",
          rating: 5,
        },
      ],
    },
  },
  textImage: {
    type: "textImage",
    title: "Texte et image",
    template: {
      title: "Notre histoire",
      text: "Lorem ipsum dolor sit amet...",
      image: "https://images.pexels.com/photos/3184292/pexels-photo-3184292.jpeg",
      imagePosition: "right",
    },
  },
};

export function PageBuilder({ initialSections = [], onSave }: PageBuilderProps) {
  const [sections, setSections] = useState<Section[]>(initialSections);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    if (active.id !== over.id) {
      setSections((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }

    setActiveId(null);
  };

  const handleAddSection = (type: SectionType) => {
    const newSection: Section = {
      id: `section-${Date.now()}`,
      ...sectionTypes[type],
    };
    setSections([...sections, newSection]);
  };

  const handleUpdateSection = (id: string, data: Partial<Section>) => {
    setSections((prevSections) =>
      prevSections.map((section) =>
        section.id === id ? { ...section, ...data } : section
      )
    );
  };

  const handleDeleteSection = (id: string) => {
    setSections((prevSections) =>
      prevSections.filter((section) => section.id !== id)
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Select onValueChange={handleAddSection}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Ajouter une section" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="banner">Bannière</SelectItem>
            <SelectItem value="featuredProducts">Produits en vedette</SelectItem>
            <SelectItem value="testimonials">Témoignages</SelectItem>
            <SelectItem value="textImage">Texte et image</SelectItem>
          </SelectContent>
        </Select>

        <Button onClick={() => onSave(sections)}>
          Enregistrer les modifications
        </Button>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={sections.map((s) => s.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-4">
            {sections.map((section) => (
              <SortableSection
                key={section.id}
                section={section}
                onUpdate={(data: Partial<Section>) => handleUpdateSection(section.id, data)}
                onDelete={() => handleDeleteSection(section.id)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
