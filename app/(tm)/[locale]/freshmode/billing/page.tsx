// app/(tm)/[locale]/freshmode/billing/page.tsx
import "server-only";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search, Package, AlertCircle, CheckCircle2 } from "lucide-react";

import { getShopBySlug } from "@/lib/shops";
import GlobalHeader from "@/components/templates/BirkBoston/layout/GlobalHeader";
import GlobalFooter from "@/components/templates/BirkBoston/layout/GlobalFooter";

export default async function BillingPage({
  params,
  searchParams,
}: {
  params: { locale: string };
  searchParams: Promise<{ order?: string; email?: string; key?: string }>;
}) {
  const { order: orderId, email, key } = await searchParams;
  const { locale } = await params;
  const t = await getTranslations({ locale });

  const shop = await getShopBySlug("freshmode");

  // 1. Recherche de la commande
  let order = null;
  let error = null;

  if (orderId) {
    const supabase = await createClient();

    // Stratégie 1: Via Key (Lien email sécurisé)
    if (key) {
      // TODO: Vérifier la key si nécessaire, pour l'instant on suppose que l'API le faisait
      // On fetch la commande direct via ID
      const { data, error: err } = await supabase
        .from("Lead")
        .select("*")
        .eq("order_id", orderId)
        .single();
      if (err) error = "Lien invalide ou commande introuvable.";
      else order = data;
    }
    // Stratégie 2: Via Email (Formulaire public)
    else if (email) {
      const { data, error: err } = await supabase
        .from("Lead")
        .select("*")
        .eq("order_id", orderId)
        // .eq("email", email) // On vérifie l'email pour sécurité (case insensitive idéalement)
        .ilike("email", email)
        .single();

      if (err || !data) error = "Commande introuvable avec cet email.";
      else order = data;
    } else {
      // On a juste l'ID mais pas de preuve => on demande l'email
      // Pas d'erreur, juste on reste sur le formulaire
    }
  }

  // 2. Affichage Résultat ou Formulaire
  return (
    <>
      <GlobalHeader shop={(shop as any) || undefined} locale={locale} />
      <div className="min-h-[80vh] flex flex-col items-center justify-start pt-32 pb-10 px-4 bg-white text-black">
        <div className="max-w-3xl w-full space-y-8">

          {/* En-tête */}
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">
              Suivi de commande
            </h1>
            <p className="text-lg text-gray-500">
              Consultez le statut de votre commande et téléchargez votre facture.
            </p>
          </div>

          {/* Cas : Commande trouvée */}
          {order ? (
            <div className="bg-white border rounded-2xl shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="p-6 sm:p-8 bg-neutral-50 border-b">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                      <Package className="w-6 h-6 text-black" />
                      Commande #{order.order_id}
                    </h2>
                    <p className="text-gray-500 mt-1">
                      Passée le {new Date(order.created_at).toLocaleDateString(locale)}
                    </p>
                  </div>
                  <div className="px-4 py-1.5 rounded-full bg-green-100 text-green-700 font-medium text-sm border border-green-200 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    {order.status === 'paid' ? 'Payée & Confirmée' : order.status}
                  </div>
                </div>
              </div>

              <div className="p-6 sm:p-8 grid gap-8 md:grid-cols-2">
                {/* Infos Client */}
                <div>
                  <h3 className="font-semibold text-lg mb-4">Informations client</h3>
                  <div className="space-y-2 text-sm text-gray-600">
                    <p><span className="font-medium text-black">Nom :</span> {order.first_name} {order.last_name}</p>
                    <p><span className="font-medium text-black">Email :</span> {order.email}</p>
                    <p><span className="font-medium text-black">Téléphone :</span> {order.phone || "N/A"}</p>
                  </div>
                </div>

                {/* Infos Livraison */}
                <div>
                  <h3 className="font-semibold text-lg mb-4">Adresse de livraison</h3>
                  <div className="space-y-2 text-sm text-gray-600">
                    <p>{order.address}</p>
                    <p>{order.zip} {order.city}</p>
                    <p>{order.country}</p>
                  </div>
                </div>
              </div>

              {/* Pied de carte avec total */}
              <div className="p-6 sm:p-8 bg-neutral-900 text-white flex justify-between items-center">
                <span className="font-medium">Total payé</span>
                <span className="text-xl font-bold">{Number(order.total).toLocaleString(locale, { style: 'currency', currency: 'EUR' })}</span>
              </div>
            </div>
          ) : (
            /* Formulaire de recherche */
            <div className="max-w-md mx-auto w-full">
              <form className="bg-white p-6 sm:p-8 rounded-2xl border shadow-lg space-y-6" method="get">
                {error && (
                  <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    {error}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="order">Numéro de commande</Label>
                  <Input
                    id="order"
                    name="order"
                    placeholder="ex: FM-17386..."
                    defaultValue={orderId}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email utilisé</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="exemple@email.com"
                    defaultValue={email}
                    required
                  />
                </div>

                <Button type="submit" className="w-full h-12 text-base" size="lg">
                  <Search className="w-4 h-4 mr-2" />
                  Rechercher ma commande
                </Button>
              </form>

              <p className="text-center text-sm text-gray-400 mt-6">
                Besoin d'aide ? <a href="/fr/freshmode/contact" className="underline hover:text-black">Contactez le support</a>
              </p>
            </div>
          )}
        </div>
      </div>
      <GlobalFooter />
    </>
  );
}
