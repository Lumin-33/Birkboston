// app/dashboard/shops/[slug]/page.tsx
import { notFound } from "next/navigation";
import supabaseService from "@/lib/supabase/service-client";
import UploadHero from "@/components/dashboard/upload-hero";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type ShopRow = {
  id: string;
  name: string | null;
  slug: string;
  settings?: Record<string, any> | null;
};

export default async function ShopDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const slug = decodeURIComponent(params.slug);

  const { data: shop, error } = await supabaseService
    .from("shops")
    .select("id, name, slug, settings")
    .eq("slug", slug)
    .maybeSingle<ShopRow>();

  if (error) throw new Error(error.message);
  if (!shop) notFound();

  return (
    <div className="container mx-auto max-w-6xl space-y-8 p-4 md:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            Boutique&nbsp;: {shop.name ?? shop.slug}
          </h1>
          <p className="text-sm text-muted-foreground">
            ID&nbsp;: {shop.id}
          </p>
        </div>
      </header>

      {/* Gestion du HERO Ticketmaster */}
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Hero Ticketmaster</h2>
        <p className="text-sm text-muted-foreground">
          Gérez ici les slides (images) et le texte (titre / sous-titre) du HERO
          utilisé par le template <span className="font-medium">TicketsMaster</span>.
          Les autres templates/shops ne sont pas affectés.
        </p>
      </section>

      <UploadHero shopId={shop.id} />
    </div>
  );
}
