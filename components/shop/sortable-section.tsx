"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GripVertical, X } from "lucide-react";

export function SortableSection({ section, onUpdate, onDelete }: any) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: section.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const renderSectionContent = () => {
    switch (section.type) {
      case "banner":
        return (
          <div className="space-y-4">
            <Input
              placeholder="Titre de la bannière"
              value={section.template.title}
              onChange={(e) =>
                onUpdate({
                  template: { ...section.template, title: e.target.value },
                })
              }
            />
            <Input
              placeholder="Sous-titre"
              value={section.template.subtitle}
              onChange={(e) =>
                onUpdate({
                  template: { ...section.template, subtitle: e.target.value },
                })
              }
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                placeholder="Texte du bouton"
                value={section.template.buttonText}
                onChange={(e) =>
                  onUpdate({
                    template: { ...section.template, buttonText: e.target.value },
                  })
                }
              />
              <Input
                placeholder="Lien du bouton"
                value={section.template.buttonLink}
                onChange={(e) =>
                  onUpdate({
                    template: { ...section.template, buttonLink: e.target.value },
                  })
                }
              />
            </div>
            <Input
              placeholder="URL de l'image de fond"
              value={section.template.backgroundImage}
              onChange={(e) =>
                onUpdate({
                  template: {
                    ...section.template,
                    backgroundImage: e.target.value,
                  },
                })
              }
            />
          </div>
        );

      case "textImage":
        return (
          <div className="space-y-4">
            <Input
              placeholder="Titre"
              value={section.template.title}
              onChange={(e) =>
                onUpdate({
                  template: { ...section.template, title: e.target.value },
                })
              }
            />
            <Textarea
              placeholder="Texte"
              value={section.template.text}
              onChange={(e) =>
                onUpdate({
                  template: { ...section.template, text: e.target.value },
                })
              }
            />
            <Input
              placeholder="URL de l'image"
              value={section.template.image}
              onChange={(e) =>
                onUpdate({
                  template: { ...section.template, image: e.target.value },
                })
              }
            />
          </div>
        );

      case "testimonials":
        return (
          <div className="space-y-4">
            <Input
              placeholder="Titre de la section"
              value={section.template.title}
              onChange={(e) =>
                onUpdate({
                  template: { ...section.template, title: e.target.value },
                })
              }
            />
            {section.template.items.map((item: any, index: number) => (
              <div key={index} className="space-y-2 border p-4 rounded-lg">
                <Input
                  placeholder="Nom"
                  value={item.name}
                  onChange={(e) => {
                    const newItems = [...section.template.items];
                    newItems[index] = { ...item, name: e.target.value };
                    onUpdate({
                      template: { ...section.template, items: newItems },
                    });
                  }}
                />
                <Textarea
                  placeholder="Témoignage"
                  value={item.text}
                  onChange={(e) => {
                    const newItems = [...section.template.items];
                    newItems[index] = { ...item, text: e.target.value };
                    onUpdate({
                      template: { ...section.template, items: newItems },
                    });
                  }}
                />
              </div>
            ))}
            <Button
              variant="outline"
              onClick={() =>
                onUpdate({
                  template: {
                    ...section.template,
                    items: [
                      ...section.template.items,
                      { name: "", text: "", rating: 5 },
                    ],
                  },
                })
              }
            >
              Ajouter un témoignage
            </Button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Card ref={setNodeRef} style={style}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="flex items-center gap-2">
          <button {...attributes} {...listeners}>
            <GripVertical className="h-5 w-5 text-muted-foreground" />
          </button>
          <span className="font-medium">{section.title}</span>
        </div>
        <Button variant="ghost" size="icon" onClick={onDelete}>
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent>{renderSectionContent()}</CardContent>
    </Card>
  );
}