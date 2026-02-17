import * as z from "zod";

// Schéma de validation pour le formulaire produit
export const productFormSchema = z.object({
  // Nom du produit (3-100 caractères)
  name: z.string()
    .min(3, "Le nom doit contenir au moins 3 caractères")
    .max(100, "Le nom ne peut pas dépasser 100 caractères"),
  
  // Description (10-1000 caractères)
  description: z.string()
    .min(10, "La description doit contenir au moins 10 caractères")
    .max(1000, "La description ne peut pas dépasser 1000 caractères"),
  
  // Prix (positif, max 2 décimales)
  price: z.string()
    .refine(
      (val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0,
      "Le prix doit être un nombre positif"
    )
    .transform((val) => parseFloat(parseFloat(val).toFixed(2))),
  
  // Prix (positif, max 2 décimales)
  old_price: z.string()
    .refine(
      (val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0,
      "Le prix barré doit être un nombre positif"
    )
    .transform((val) => parseFloat(parseFloat(val).toFixed(2))),
  
  // Stock (entier positif)
  stock: z.string()
    .refine(
      (val) => !isNaN(parseInt(val)) && parseInt(val) >= 0,
      "Le stock doit être un nombre entier positif"
    )
    .transform((val) => parseInt(val)),
  
  // Images (tableau de fichiers)
  images: z.array(z.instanceof(File)).default([]),
  
  // Statut actif/inactif
  isActive: z.boolean().default(true),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;