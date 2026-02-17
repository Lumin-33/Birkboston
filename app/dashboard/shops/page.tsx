// app/dashboard/shops/page.tsx
"use client";

import { useEffect, useLayoutEffect, useState, useRef } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import gsap from "gsap";
import Link from "next/link";
import {
  Card,
  CardHeader,
  CardContent,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Loader2, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import UploadHero from "@/components/dashboard/upload-hero";

export default function ShopsPage() {
  const supabase = createClientComponentClient();
  const [shops, setShops] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // extrait la locale depuis l'URL
  const pathname =
    typeof window !== "undefined" ? window.location.pathname : "";
  const locale = pathname.split("/")[1] || "fr";

  // 1️⃣ fetch shops
  useEffect(() => {
    supabase
      .from("shops")
      .select("*")
      .then(({ data, error }) => {
        if (!error) setShops(data || []);
        setLoading(false);
      });
  }, [supabase]);

  // 2️⃣ GSAP après rendu pour animer les cartes
  useLayoutEffect(() => {
    if (!loading && containerRef.current) {
      gsap.fromTo(
        containerRef.current.children,
        { autoAlpha: 0, y: 20 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.6,
          ease: "power3.out",
          stagger: 0.1,
        }
      );
    }
  }, [loading, shops]);

  return (
    <section className="p-4 md:p-6">
      {/* Entête mobile */}
      <div className="flex justify-between items-center mb-6 md:hidden">
        <h2 className="text-2xl font-bold">Boutiques</h2>
        <button
          className="p-2 rounded-md border"
          onClick={() => setMobileMenuOpen((o) => !o)}
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Menu mobile avec voile */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="bg-white w-64 p-4 shadow-lg flex flex-col gap-4">
            {/* …votre menu latéral mobile… */}
          </div>
          <div
            className="flex-1 bg-black bg-opacity-30"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Grille desktop (pas de voile) */}
      <div
        ref={containerRef}
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
      >
        {loading ? (
          <div className="col-span-full flex justify-center py-12">
            <Loader2 className="animate-spin w-6 h-6 text-muted-foreground" />
          </div>
        ) : shops.length === 0 ? (
          <p className="text-muted-foreground">
            Aucune boutique enregistrée.
          </p>
        ) : (
          shops.map((shop) => (
            <Card
              key={shop.id}
              className="shop-card hover:shadow-lg transition-shadow"
            >
              <CardHeader>
                <CardTitle>{shop.name}</CardTitle>
                <CardDescription>
                  Domaine :{" "}
                  <a
                    href={
                      shop.custom_domain
                        ? `https://${shop.custom_domain}`
                        : `/${locale}/${shop.slug}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline text-blue-600 hover:text-blue-800"
                  >
                    {shop.custom_domain ?? shop.slug}
                  </a>
                </CardDescription>
              </CardHeader>

              <CardContent className="flex flex-col gap-2 mt-2">
                {/* Aperçu local */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    window.open(
                      `/${locale}/preview/${shop.slug}/`,
                      "_blank",
                      "noopener"
                    )
                  }
                >
                  👁️ Aperçu local
                </Button>

                {/* Visiter le site (prod ou custom) */}
                <a
                  href={
                    shop.custom_domain
                      ? `https://${shop.custom_domain}`
                      : `/${locale}/${shop.slug}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center px-3 py-1 text-sm font-medium text-blue-600 border border-blue-200 rounded-md hover:bg-blue-50"
                >
                  Visiter le site
                </a>

                {/* Upload Hero Image */}
                <UploadHero shopId={shop.id} />

                <div className="h-px w-full bg-muted my-3" />

                {/* Modifier / Supprimer */}
                <div className="flex gap-4">
                  <Link
                    href={`/dashboard/shops/${shop.slug}/edit`}
                    className="underline text-blue-700"
                  >
                    Modifier
                  </Link>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={async () => {
                      if (
                        confirm(`Supprimer la boutique "${shop.name}" ?`)
                      ) {
                        try {
                          // 1. Supprimer les media_assets
                          const { error: mediaErr } = await supabase
                            .from("media_assets")
                            .delete()
                            .eq("shop_id", shop.id);
                          
                          if (mediaErr) {
                            console.error("Erreur suppression media_assets:", mediaErr);
                            alert(`Erreur lors de la suppression des assets: ${mediaErr.message}`);
                            return;
                          }

                          // 2. Supprimer les produits
                          const { error: prodErr } = await supabase
                            .from("products")
                            .delete()
                            .eq("shop_id", shop.id);
                          
                          if (prodErr) {
                            console.error("Erreur suppression produits:", prodErr);
                            alert(`Erreur lors de la suppression des produits: ${prodErr.message}`);
                            return;
                          }

                          // 3. Supprimer la boutique
                          const { error } = await supabase
                            .from("shops")
                            .delete()
                            .eq("id", shop.id);
                          
                          if (error) {
                            console.error("Erreur suppression boutique:", error);
                            alert(`Erreur: ${error.message}`);
                          } else {
                            setShops((prev) =>
                              prev.filter((s) => s.id !== shop.id)
                            );
                            alert("Boutique supprimée avec succès");
                          }
                        } catch (err: any) {
                          console.error("Exception suppression:", err);
                          alert(`Erreur: ${err.message}`);
                        }
                      }
                    }}
                  >
                    Supprimer
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </section>
  );
}
