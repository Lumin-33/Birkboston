"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast"; // Ou adapte selon ton système

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Props = {
  shopId: string;
};

export function CheckoutDescriptionField({ shopId }: Props) {
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Charge la description à l’arrivée
  useEffect(() => {
    if (!shopId) return;
    setLoading(true);
    (async () => {
      const { data } = await supabase
        .from("shops")
        .select("settings")
        .eq("id", shopId)
        .single();
      if (data?.settings?.checkout_description) {
        setDescription(data.settings.checkout_description);
      } else {
        setDescription("");
      }
      setLoading(false);
    })();
  }, [shopId]);

  // Handler pour sauvegarder la description
  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase
      .from("shops")
      .update({
        settings: {
          checkout_description: description
        }
      })
      .eq("id", shopId);
    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Description enregistrée !" });
    }
    setSaving(false);
  }

  return (
    <form onSubmit={handleSave} className="space-y-2 mt-6 max-w-lg">
      <Label>Description personnalisée sur la page de paiement</Label>
      <Input
        value={description}
        onChange={e => setDescription(e.target.value)}
        placeholder="ex : Commande MyGoose France"
        disabled={loading}
      />
      <div>
        <Button type="submit" disabled={saving || loading}>
          {saving ? "Enregistrement..." : "Enregistrer"}
        </Button>
      </div>
      <div className="text-xs text-muted-foreground">
        Cette description s'affichera sur PayPal, Apple Pay, etc.<br />
        Laisse vide pour utiliser la marque par défaut de la boutique.
      </div>
    </form>
  );
}
