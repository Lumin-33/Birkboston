"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Upload, AlertCircle } from "lucide-react";
import * as XLSX from "xlsx";

interface ImportProduct {
  nom: string;
  categorie: string;
  prix: number;
  stock: number;
  description?: string;
}

interface ImportProductsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (products: ImportProduct[]) => void;
}

/**
 * Composant de dialogue pour l'import de produits via Excel
 * Permet de charger un fichier .xlsx et de prévisualiser les données
 */
export function ImportProductsDialog({
  isOpen,
  onClose,
  onImport,
}: ImportProductsDialogProps) {
  const [importedProducts, setImportedProducts] = useState<ImportProduct[]>([]);
  const [error, setError] = useState<string>("");

  /**
   * Gère le chargement et la lecture du fichier Excel
   */
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setError("");

    if (!file) return;

    // Vérification de l'extension
    if (!file.name.endsWith('.xlsx')) {
      setError("Veuillez sélectionner un fichier Excel (.xlsx)");
      return;
    }

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      // Validation des données
      const products = jsonData.map((row: any) => ({
        nom: row.nom || row.Nom || "",
        categorie: row.categorie || row.Categorie || "",
        prix: Number(row.prix || row.Prix || 0),
        stock: Number(row.stock || row.Stock || 0),
        description: row.description || row.Description || "",
      }));

      // Vérification des données requises
      const invalidProducts = products.filter(
        p => !p.nom || !p.categorie || p.prix <= 0 || p.stock < 0
      );

      if (invalidProducts.length > 0) {
        setError("Certaines lignes contiennent des données invalides");
        return;
      }

      setImportedProducts(products);
    } catch (err) {
      setError("Erreur lors de la lecture du fichier");
      console.error(err);
    }
  };

  /**
   * Gère l'import final des produits
   */
  const handleImport = async () => {
    try {
      await onImport(importedProducts);
      setImportedProducts([]);
      onClose();
    } catch (err) {
      setError("Erreur lors de l'import des produits");
      console.error(err);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[800px]">
        <DialogHeader>
          <DialogTitle>Importer des produits</DialogTitle>
          <DialogDescription>
            Sélectionnez un fichier Excel (.xlsx) contenant la liste des produits à importer.
            Le fichier doit contenir les colonnes : nom, categorie, prix, stock, description (optionnelle).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Zone de upload */}
          <div className="flex items-center gap-4">
            <Input
              type="file"
              accept=".xlsx"
              onChange={handleFileUpload}
              className="flex-1"
            />
            <Button variant="outline" onClick={() => window.open("/template-import-produits.xlsx")}>
              Télécharger le modèle
            </Button>
          </div>

          {/* Message d'erreur */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Aperçu des données */}
          {importedProducts.length > 0 && (
            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nom</TableHead>
                    <TableHead>Catégorie</TableHead>
                    <TableHead className="text-right">Prix</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead className="hidden md:table-cell">Description</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {importedProducts.map((product, index) => (
                    <TableRow key={index}>
                      <TableCell>{product.nom}</TableCell>
                      <TableCell>{product.categorie}</TableCell>
                      <TableCell className="text-right">{product.prix.toFixed(2)} €</TableCell>
                      <TableCell className="text-right">{product.stock}</TableCell>
                      <TableCell className="hidden md:table-cell">{product.description}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button
            onClick={handleImport}
            disabled={importedProducts.length === 0}
          >
            <Upload className="mr-2 h-4 w-4" />
            Importer {importedProducts.length} produits
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}