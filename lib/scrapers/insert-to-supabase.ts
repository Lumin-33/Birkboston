import  supabase  from '../supabase/service-client';

export async function insertProduct(product: {
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  slug: string;
  oldPrice: number | null;
  sizes: string[];
  color: string | null;
  sourceUrl?: string;
}, shopName: string): Promise<void> {
  const { name, description, price, imageUrl, slug, oldPrice, sizes, color, sourceUrl } = product;

  // 🔄 Vérifie ou crée le shop
  const { data: shop, error: shopError } = await supabase
    .from('shops')
    .select('id')
    .eq('name', shopName)
    .single();

  let SHOP_ID = shop?.id;

  if (!SHOP_ID) {
    const { data: newShop, error: shopInsertError } = await supabase
      .from('shops')
      .insert([
        {
          name: shopName,
          url_source: sourceUrl || null,
          source_type: 'scraper',
          created_by: 'automated-script',
        }
      ])
      .select()
      .single();

    if (shopInsertError || !newShop) {
      throw new Error(`❌ Impossible de créer le shop : ${shopName}`);
    }

    SHOP_ID = newShop.id;
    console.log(`✅ Nouveau shop créé : ${shopName}`);
  }

  // 🏷 Création ou récupération de catégorie
  const categoryName = 'Chaussures Golden Goose'; // ou basé sur product.name
  let categoryId: string | null = null;

  const { data: existingCategory } = await supabase
    .from('categories')
    .select('id')
    .eq('name', categoryName)
    .single();

  if (existingCategory) {
    categoryId = existingCategory.id;
  } else {
        const categorySlug = categoryName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
    const { data: newCategory, error: insertCategoryError } = await supabase
      .from('categories')
     .insert([{ name: categoryName, slug: categorySlug }])
      .select()
      .single();

    if (insertCategoryError) {
      console.error("❌ Erreur création catégorie :", insertCategoryError.message);
    } else {
      categoryId = newCategory.id;
    }
  }

  // 🔍 Vérifie si le produit existe déjà
  const { data: existing } = await supabase
    .from('products')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();

  if (existing) {
    console.log(`ℹ️ Produit déjà existant : ${name}`);
    return;
  }

  // ✅ Insertion du produit
  const { error } = await supabase.from('products').insert([
    {
      shop_id: SHOP_ID,
      name,
      description,
      price,
      image_url: imageUrl,
      slug,
      old_price: oldPrice,
      category_id: categoryId,
      is_active: true,
      is_best_seller: false,
      sizes,
      color,
    },
  ]);

  if (error) {
    console.error(`❌ Erreur insertion pour ${name} : ${error.message}`);
  } else {
    console.log(`✅ Produit inséré : ${name}`);
  }
}