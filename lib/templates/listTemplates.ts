// lib/templates/listTemplates.ts
import fs from "fs";
import path from "path";

export interface TemplateMeta {
  slug: string;                 // ex: "ticketsmaster"
  name: string;                 // ex: "TicketsMaster"
  preview: string;              // /templates/<slug>-desktop.png
  preview_mobile: string;       // /templates/<slug>-mobile.png
  default_colors: Record<string, string>;
  default_components: string[];
}

type DirEnt = { slug: string; name: string; absDir: string };

function safeReadJSON(filePath: string): any | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const txt = fs.readFileSync(filePath, "utf8");
    return JSON.parse(txt);
  } catch {
    return null;
  }
}

function listTemplateDirs(root: string): DirEnt[] {
  // On supporte les deux formes :
  //  - /components/templates/TicketsMaster/Template.tsx   (dossier)
  //  - /components/templates/TicketsMasterTemplate.tsx    (fichier à la racine)
  const out: DirEnt[] = [];

  const items = fs.readdirSync(root, { withFileTypes: true });

  for (const ent of items) {
    if (ent.isDirectory()) {
      const absDir = path.join(root, ent.name);
      const hasTemplate =
        fs.existsSync(path.join(absDir, "Template.tsx")) ||
        fs.existsSync(path.join(absDir, "Template.jsx")) ||
        fs.existsSync(path.join(absDir, "index.tsx")) ||
        fs.existsSync(path.join(absDir, "index.jsx"));

      if (hasTemplate) {
        out.push({
          name: ent.name,                         // "TicketsMaster"
          slug: ent.name.toLowerCase(),           // "ticketsmaster"
          absDir,
        });
      }
    } else if (ent.isFile()) {
      const file = ent.name;
      if (file.endsWith("Template.tsx") || file.endsWith("Template.jsx")) {
        const name = file.replace(/Template\.(t|j)sx$/, "");  // "TicketsMaster"
        out.push({
          name,
          slug: name.toLowerCase(),
          absDir: root,
        });
      }
    }
  }
  return out;
}

export function getAvailableTemplates(): TemplateMeta[] {
  const templatesRoot = path.join(process.cwd(), "components", "templates");
  if (!fs.existsSync(templatesRoot)) return [];

  const entries = listTemplateDirs(templatesRoot);

  const items: TemplateMeta[] = entries.map(({ slug, name, absDir }) => {
    // Optionnel : components/templates/<Name>/meta.json
    const metaJson =
      safeReadJSON(path.join(absDir, "meta.json")) ??
      safeReadJSON(path.join(absDir, name, "meta.json")); // tolérance

    const default_colors =
      metaJson && typeof metaJson.default_colors === "object" && metaJson.default_colors
        ? metaJson.default_colors
        : {};

    const default_components =
      Array.isArray(metaJson?.default_components) ? metaJson.default_components : [];

    return {
      slug,
      name,
      preview: `/templates/${slug}-desktop.png`,
      preview_mobile: `/templates/${slug}-mobile.png`,
      default_colors,
      default_components,
    };
  });

  return items;
}
