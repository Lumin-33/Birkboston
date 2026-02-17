import { parse } from 'csv-parse/sync';
import { z } from 'zod';
import slugify from 'slugify';
import { SupabaseClient } from '@supabase/supabase-js';

// Vérifie si le champ est un champ UUID (id ou *id)
function isUUIDField(field: string) {
  return field === 'id' || field.endsWith('_id');
}

// Formate un UUID valide ou null si vide/non valide
function normalizeUUID(val: string | null | undefined) {
  if (!val || val.trim() === '') return null;
  return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(val)
    ? val
    : null;
}

// Nettoyage images (toujours array, jamais string encodée dans string)
function sanitizeImagesColumn(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    let parsed = JSON.parse(raw);

    // Cas spécial : [ "[url1]", "[url2]" ]
    if (
      Array.isArray(parsed) &&
      parsed.length === 1 &&
      typeof parsed[0] === 'string' &&
      parsed[0].trim().startsWith('[') &&
      parsed[0].trim().endsWith(']')
    ) {
      try {
        parsed = JSON.parse(parsed[0]);
      } catch {}
    }

    if (Array.isArray(parsed)) {
      return parsed.map(url =>
        typeof url === 'string'
          ? url.replace(/^[\s"']+|[\s"']+$/g, '').trim()
          : ''
      ).filter(Boolean);
    }
    if (typeof parsed === 'string') {
      return parsed
        .split(/[,;\n\r\\]+/g)
        .map(url => url.replace(/^[\s"']+|[\s"']+$/g, '').trim())
        .filter(Boolean);
    }
    return [];
  } catch {
    // Si pas du JSON, traite comme CSV simple
    return raw
      .split(/[,;\n\r\\]+/g)
      .map(url => url.replace(/^[\s"']+|[\s"']+$/g, '').trim())
      .filter(Boolean);
  }
}

function normalizeNumber(raw: string | null | undefined) {
  if (!raw) return null;
  let val = String(raw)
    .replace(/[^\d,.\-]/g, '')
    .replace(/,/g, '.')
    .replace(/\u202f|\xa0| /g, '');
  const n = Number(val);
  return isNaN(n) ? null : n;
}

// Validation stricte : tout nullable sauf name, price, shop_id
const ProductCSVRow = z.object({
  brand: z.string().optional().nullable(),
  name: z.string(),
  description: z.string().optional().nullable(),
  price: z.string(),
  image_url: z.string().optional().nullable(),
  slug: z.string().optional().nullable(),
  images: z.string().optional().nullable(),
  old_price: z.string().optional().nullable(),
  supplier_price: z.string().optional().nullable(),
  sizes: z.string().optional().nullable(),
  sub_category: z.string().optional().nullable(),
  shop_id: z.string(),
  gender: z.string().optional().nullable(),
  category_id: z.string().optional().nullable(),
});

export function parseCSVBuffer(buffer: Buffer) {
  const raw = buffer.toString('utf-8');
  const records = parse(raw, {
    columns: header => header.map((h: string) => {
      const col = h.trim().toLowerCase();
      if (col === 'images (jsonb)') return 'images';
      if (col === 'image url') return 'image_url';
      if (col === 'images_url') return 'image_url'; // legacy alias
      return col.replace(/ /g, '_');
    }),
    skip_empty_lines: true,
    trim: true,
  });
  return records;
}

export async function validateAndEnrichProducts(
  rows: any[],
  shopId: string,
  supabase: SupabaseClient<any, "public", any>
) {
  const validProducts = [];
  const skipped = [];
  const slugs = [];

  // Première passe : récupération de tous les slugs
  for (const row of rows) {
    const parsed = ProductCSVRow.safeParse(row);
    if (!parsed.success) continue;
    const product = parsed.data;
    const slug = product.slug || slugify(product.name, { lower: true, strict: true });
    slugs.push(slug);
  }

  // Check des slugs déjà présents (évite les doublons)
  const { data: existing } = await supabase
    .from('products')
    .select('slug')
    .eq('shop_id', shopId)
    .in('slug', slugs);

  const existingSlugs = new Set((existing || []).map((p: { slug: string }) => p.slug));

  for (const row of rows) {
    const parsed = ProductCSVRow.safeParse(row);
    if (!parsed.success) continue;
    const product = parsed.data;
    const slug = product.slug || slugify(product.name, { lower: true, strict: true });

    if (existingSlugs.has(slug)) {
      skipped.push({ ...product, reason: "duplicate_slug" });
      continue;
    }

    // Patch UUID fields : "" => null, vrai UUID OK
    const patched: any = { ...product };
    for (const field of Object.keys(patched)) {
      if (isUUIDField(field)) {
        patched[field] = normalizeUUID(patched[field]);
      }
    }

    // Images
    let imagesArr = sanitizeImagesColumn(patched.images);
    // Si images vide mais image_url existe, on l'ajoute
    if ((!imagesArr || imagesArr.length === 0) && patched.image_url) {
      imagesArr = [patched.image_url.trim()];
    }
    if (patched.image_url && imagesArr.length > 0) {
      imagesArr = Array.from(new Set(imagesArr));
    }

    // On garantit image_url = string (ou null)
    let imageUrl = patched.image_url ? patched.image_url.trim() : null;
    if (!imageUrl && imagesArr.length > 0) {
      imageUrl = imagesArr[0];
    }

    const newProduct = {
      ...patched,
      shop_id: normalizeUUID(patched.shop_id || shopId),
      category_id: normalizeUUID(patched.category_id),
      price: normalizeNumber(patched.price) ?? 0,
      old_price: normalizeNumber(patched.old_price),
      supplier_price: normalizeNumber(patched.supplier_price),
      is_active: true,
      slug,
      images: imagesArr,      // TOUJOURS tableau JS propre
      image_url: imageUrl,    // TOUJOURS string ou null
      stock: normalizeNumber((patched as any).stock) ?? 1000,
      is_best_seller: false,
      gender: patched.gender?.trim() || null,
    };

    validProducts.push(newProduct);
  }

  return { validProducts, skipped };
}
