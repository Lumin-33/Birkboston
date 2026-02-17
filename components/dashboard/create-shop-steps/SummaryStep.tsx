"use client";
import { Button } from "@/components/ui/button";
import { LoaderPulse } from "@/components/dashboard/LoaderPulse";

type FormState = {
  name: string;
  slug: string;
  template: string;
  colors: Record<string, string>;
  components: string[];
  payment_provider: string;
  templateObj: any;
  custom_domain?: string; // ✅ NOUVEAU
};

export function SummaryStep({
  form,
  loading,
  success,
  error,
  onPrev,
  onSubmit,
  onReset,
  shopSlug,
}: {
  form: FormState;
  loading: boolean;
  success: boolean;
  error: string | null;
  onPrev: () => void;
  onSubmit: () => void;
  onReset: () => void;
  shopSlug: string | null;
}) {
  return (
    <div className="space-y-8">
      <div>
        <div className="flex justify-between mb-3">
          <h2 className="text-lg font-bold">Récapitulatif</h2>
          <Button variant="ghost" type="button" onClick={onPrev}>
            ← Précédent
          </Button>
        </div>
        <div className="bg-gray-50 rounded-xl p-4 shadow space-y-2 text-sm">
          <div>
            <b>Nom :</b> {form.name}
          </div>
          <div>
            <b>Slug :</b> {form.slug}
          </div>
          <div>
            <b>Template :</b> {form.template}
          </div>
          <div>
            <b>Domaine :</b> {form.custom_domain || `${form.slug}.vercel.app`}
          </div>
          <div>
            <b>Couleurs :</b>{" "}
            {Object.entries(form.colors || {})
              .map(([k, v]) => `${k}: ${v}`)
              .join(", ")}
          </div>
          <div>
            <b>Composants :</b> {(form.components || []).join(", ")}
          </div>
          <div>
            <b>Paiement :</b> {form.payment_provider}
          </div>
        </div>
      </div>
      {error && <div className="text-red-600">{error}</div>}
      {success && (
        <div className="bg-green-100 text-green-800 p-3 rounded font-semibold flex flex-col items-center gap-2">
          Boutique créée avec succès ! 🎉
          {shopSlug && (
            <a
              href={`/dashboard/shops/${shopSlug}/edit`}
              className="text-[#13C49B] underline text-sm"
            >
              Voir ma boutique
            </a>
          )}
          <Button type="button" onClick={onReset} variant="outline" className="mt-2">
            + Nouvelle boutique
          </Button>
        </div>
      )}
      <div className="flex gap-2 justify-end">
        <Button type="button" onClick={onPrev} variant="outline" disabled={loading || success}>
          Précédent
        </Button>
        <Button type="button" onClick={onSubmit} disabled={loading || success}>
          {loading ? (
            <span className="flex items-center gap-2">
              <LoaderPulse />
              Création en cours...
            </span>
          ) : (
            "Créer la boutique"
          )}
        </Button>
      </div>
    </div>
  );
}
