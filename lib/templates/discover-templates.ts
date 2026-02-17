// lib/templates/discover-templates.ts
import fs from "fs";
import path from "path";

// Le chemin du dossier des templates
const templatesDir = path.resolve(process.cwd(), "components/templates");

export type TemplateMeta = {
  slug: string;
  name: string;
  file: string;
  preview?: string; // Optionnel : à rajouter selon ta logique
};

export function discoverTemplates(): TemplateMeta[] {
  if (!fs.existsSync(templatesDir)) return [];
  const files = fs.readdirSync(templatesDir);
  return files
    .filter(
      (f) =>
        f.endsWith("Template.tsx") &&
        !["ShopTemplateRenderer.tsx", "index.ts", "index.tsx"].includes(f)
    )
    .map((f) => {
      const slug = f.replace("Template.tsx", "").toLowerCase();
      return {
        slug,
        name: slug.charAt(0).toUpperCase() + slug.slice(1),
        file: f,
        // preview: `/templates/${slug}.jpg`, // active si tu ajoutes des images
      };
    });
}
