"use client";
// components/dashboard/ProductEditForm.tsx
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const schema = z.object({
  name: z.string().min(3),
  description: z.string().optional(),
  price: z.coerce.number().nonnegative(),
  old_price: z.coerce.number().nonnegative(),
  stock: z.coerce.number().nonnegative(),
  category_id: z.string().optional(), // <-- plus de min(1)
});

export default function ProductEditForm({ initialData, onUpdated, onCancel }: any) {
  const [categories, setCategories] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/categories?root=1")
      .then((res) => res.json())
      .then((res) => setCategories(res.data || []));
  }, []);

  // La catégorie initiale est bien undefined si elle n'est pas trouvée dans la liste
  const defaultCategoryId =
    categories.find((cat) => cat.id === initialData.category_id)
      ? initialData.category_id
      : undefined;

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initialData.name,
      description: initialData.description ?? "",
      price: initialData.price,
      old_price: initialData.old_price,
      stock: initialData.stock,
      category_id: defaultCategoryId,
    },
  });

  const handleSubmit = async (values: any) => {
    setSaving(true);
    const res = await fetch(`/api/products/${initialData.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        name: values.name,
        description: values.description,
        price: Number(values.price),
        old_price: Number(values.old_price),
        stock: Number(values.stock),
        category_id: values.category_id || null,
      }),
      headers: { "Content-Type": "application/json" },
    });
    setSaving(false);
    const result = await res.json();
    if (result.success) {
      onUpdated(result.data);
    } else {
      alert(result.error || "Erreur inconnue");
    }
  };

  // S'assure que la valeur du select est soit une catégorie existante, soit undefined
  const currentCategoryId = form.watch("category_id");
  const selectValue =
    categories.find((c) => c.id === currentCategoryId)
      ? currentCategoryId
      : undefined;

  return (
    <form className="space-y-3" onSubmit={form.handleSubmit(handleSubmit)}>
      <Input {...form.register("name")} placeholder="Nom du produit" />
      <textarea
        {...form.register("description")}
        placeholder="Description du produit"
        className="w-full border rounded p-2 mb-2"
        rows={2}
      />
      <Input
        type="number"
        {...form.register("price", { valueAsNumber: true })}
        placeholder="Prix"
        min={0}
      />
      <Input
        type="number"
        {...form.register("old_price", { valueAsNumber: true })}
        placeholder="Prix barré"
        min={0}
      />
      <Input
        type="number"
        {...form.register("stock", { valueAsNumber: true })}
        placeholder="Stock"
        min={0}
      />
      <Select
        value={selectValue}
        onValueChange={(v) => form.setValue("category_id", v)}
      >
        <SelectTrigger>
          <SelectValue placeholder="Catégorie" />
        </SelectTrigger>
        <SelectContent>
          {/* Ne pas mettre d’option vide ici */}
          {categories.map((cat) => (
            <SelectItem key={cat.id} value={cat.id}>
              {cat.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="flex gap-2 mt-3">
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? "Enregistrement..." : "Enregistrer"}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onCancel} disabled={saving}>
          Annuler
        </Button>
      </div>
    </form>
  );
}