// components/supplier/settings-overview.tsx
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export default function SupplierSettingsOverview() {
  const [shopName, setShopName] = useState("");
  const [email, setEmail] = useState("");

  const handleSave = () => {
    // 🔧 Tu peux remplacer ça par un appel API ou Supabase
    console.log("✅ Données enregistrées :", { shopName, email });
  };

  return (
    <div className="space-y-8 max-w-xl mx-auto">
      <h2 className="text-2xl font-semibold">Paramètres de la boutique</h2>

      <Card>
        <CardContent className="space-y-6 pt-6">
          <div className="space-y-2">
            <Label htmlFor="shopName">Nom de la boutique</Label>
            <Input
              id="shopName"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="Ma boutique élégante"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Adresse email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contact@maboutique.com"
            />
          </div>

          <Button onClick={handleSave}>Enregistrer</Button>
        </CardContent>
      </Card>
    </div>
  );
}
