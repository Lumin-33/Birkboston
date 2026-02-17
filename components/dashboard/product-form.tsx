"use client";

import * as z from "zod";
import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ImagePlus, Trash2 } from "lucide-react";

const productFormSchema = z.object({
  name: z.string().min(3).max(100),
  description: z.string().min(10).max(1000),
  price: z.number().min(0),
  old_price: z.number().min(0),
  stock: z.number().min(0),
  category: z.string().min(1, "Veuillez sélectionner une catégorie"),
  isActive: z.boolean().default(true),
  images: z.array(z.string().url()).default([]),
});
type ProductFormValues = z.infer<typeof productFormSchema>;

interface ProductFormProps {
  initialData?: ProductFormValues;
  mode: "create" | "edit";
  onSubmit: (data: ProductFormValues) => void;
}

export function ProductForm({ initialData, mode, onSubmit }: ProductFormProps) {
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: initialData || {
      name: "",
      description: "",
      price: 0,
      old_price: 0,
      stock: 0,
      category: "",
      isActive: true,
      images: [],
    },
  });

  // Dynamically fetch categories (root only)
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [catLoading, setCatLoading] = useState(true);

  useEffect(() => {
    setCatLoading(true);
    fetch("/api/categories/root")
      .then((r) => r.json())
      .then((data) => setCategories(data))
      .catch(() => setCategories([]))
      .finally(() => setCatLoading(false));
  }, []);

  const handleSubmit = (values: ProductFormValues) => {
    onSubmit(values);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
        {/* ...Les autres champs inchangés... */}

        {/* Catégorie dynamique */}
        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Catégorie</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={catLoading ? "Chargement..." : "Sélectionnez une catégorie"} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {catLoading && <div className="p-2 text-sm">Chargement…</div>}
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                  {(!catLoading && categories.length === 0) && (
                    <div className="p-2 text-sm text-muted-foreground">Aucune catégorie trouvée</div>
                  )}
                </SelectContent>
              </Select>
              <FormDescription>
                Catégorie principale du produit pour le classement.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* ...Le reste du formulaire inchangé... */}
        {/* (Garde tes autres champs exactement comme avant ici) */}
      </form>
    </Form>
  );
}
