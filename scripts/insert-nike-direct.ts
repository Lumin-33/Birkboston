import "dotenv/config";
import { createClient } from '@supabase/supabase-js';
import slugify from 'slugify';

// Config
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!; // Must use Service Role to bypass RLS
const supabase = createClient(supabaseUrl, supabaseKey);

const productData = {
    name: "Nike Mind 001",
    subtitle: "Mules d'avant-match pour homme",
    price: 89.99,
    old_price: 119.99,
    description: "Mules d'avant-match pour homme\n\nEt si tu pouvais améliorer ta routine d'avant-match grâce à une chaussure qui éveille ta conscience ? Découvre la Nike Mind. Les grands nœuds de la semelle extérieure poussent contre ton pied lorsque tu te déplaces, engageant les zones sensorielles du cerveau pour t'aider à rester dans le moment présent et à ne faire qu'un avec ton environnement. Parce que dans n'importe quel jeu, la victoire est dans la tête.\n\nStimule tes sens\nDéveloppés par le Nike Mind Science Department, les 22 points de pression bougent de haut en bas contre ton pied et stimulent les zones sensorielles du cerveau. C'est scientifiquement prouvé.",
    shop_id: "0f64b389-7439-459a-a15d-ac03702251a6",
    category_slug: "chaussures",
    image_url: "https://static.nike.com/a/images/t_web_pdp_1728_v1/f_auto,u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/e328afc7-0923-4933-9b97-3133ad367d46/NIKE+MIND+001.png",
    images: [
        "https://static.nike.com/a/images/t_web_pdp_1728_v1/f_auto,u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/ebabbd86-f718-4cfd-8411-d8eb2456f85c/NIKE+MIND+001.png",
        "https://static.nike.com/a/images/t_web_pdp_1728_v1/f_auto,u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/1b3e61db-266f-4240-81d1-1fc2ee3838cf/NIKE+MIND+001.png",
        "https://static.nike.com/a/images/t_web_pdp_1728_v1/f_auto,u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/a9294f9e-910e-4ef5-9259-0212a61ce99a/NIKE+MIND+001.png",
        "https://static.nike.com/a/images/t_web_pdp_1728_v1/f_auto,u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/df2da279-1c2d-43bd-845e-aa0f789ea40d/NIKE+MIND+001.png"
    ],
    colors: [
        { name: "Solar Red/Hyper Crimson/Noir/Chrome", image: "https://static.nike.com/a/images/t_PDP_144_v1/f_auto,q_auto:eco/ebabbd86-f718-4cfd-8411-d8eb2456f85c/NIKE+MIND+001.png" },
        { name: "Light Smoke Grey/Photon Dust/Hyper Crimson/Chrome", image: "https://static.nike.com/a/images/t_PDP_144_v1/f_auto,q_auto:eco/988111eb-8234-475c-953f-3813db04418e/NIKE+MIND+001.png" },
        { name: "Noir/Hyper Crimson/Blanc/Chrome", image: "https://static.nike.com/a/images/t_PDP_144_v1/f_auto,q_auto:eco/ef2f4720-6ad2-4457-94b5-7a2390cf3cec/NIKE+MIND+001.png" }
    ],
    sizes: ["40", "41", "42", "42.5", "43", "44", "44.5", "45", "46"],
    stars: 4.1,
    review_count: 53,
    is_active: true,
    stock: 25
};

async function getOrCreateCategory(slug: string, name: string) {
    const { data: existing } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', slug)
        .single();

    if (existing) return existing.id;

    const { data: inserted, error } = await supabase
        .from('categories')
        .insert({ slug, name, label: "Chaussures" })
        .select()
        .single();

    if (error) {
        console.error("❌ Erreur lors de la création de la catégorie :", error.message);
        return null;
    }
    return inserted.id;
}

async function insertProduct() {
    console.log("🚀 Lancement de l'insertion directe du produit Nike Mind 001...");

    const category_id = await getOrCreateCategory(productData.category_slug, "Chaussures");

    if (!category_id) {
        console.error("❌ Impossible de continuer sans category_id.");
        return;
    }

    // Robust Image handling
    const heroUrl = productData.image_url.replace(/\/t_[^/]+/, '/t_web_pdp_1728_v1');
    const allImages = productData.images.map(img => img.replace(/\/t_[^/]+/, '/t_web_pdp_1728_v1'));

    const slug = slugify(productData.name, { lower: true, strict: true });

    const { data: product, error: productError } = await supabase
        .from('products')
        .upsert({
            name: productData.name,
            slug: slug,
            description: productData.description,
            price: productData.price,
            old_price: productData.old_price,
            shop_id: productData.shop_id,
            image_url: heroUrl,
            images: allImages,
            colors: productData.colors,
            sizes_json: productData.sizes,
            stars: productData.stars,
            review_count: productData.review_count,
            is_active: productData.is_active,
            stock: productData.stock,
            category_id: category_id
        }, { onConflict: 'slug' })
        .select()
        .single();

    if (productError) {
        console.error("❌ Erreur d'insertion :", productError.message);
        return;
    }

    console.log("✅ Produit inséré avec succès ! ID:", product.id);
    console.log("🔗 URL produit : /products/" + slug);
}

insertProduct();
