// components/shop/media-library.tsx
"use client";

import { useState, useEffect } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Image, Trash2, Upload, Search, Check } from "lucide-react";

// Ajoute les props picker
export function MediaLibrary({
  shopId,
  onSelectImage,
  showPicker = false,
}: {
  shopId: string;
  onSelectImage?: (url: string) => void;
  showPicker?: boolean;
}) {
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const supabase = createClientComponentClient();

  useEffect(() => {
    fetchAssets();
  }, []);

  async function fetchAssets() {
    const { data } = await supabase
      .from("media_assets")
      .select("*")
      .eq("shop_id", shopId)
      .order("created_at", { ascending: false });

    setAssets(data || []);
    setLoading(false);
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      const path = `${shopId}/${Date.now()}-${file.name}`;
      const { error } = await supabase.storage.from("media").upload(path, file);
      if (error) {
        console.error("Erreur upload:", error);
        continue;
      }
      const { data: { publicUrl } } = supabase.storage
        .from("media")
        .getPublicUrl(path);

      await supabase.from("media_assets").insert({
        shop_id: shopId,
        name: file.name,
        url: publicUrl,
        type: file.type,
        size: file.size,
      });
    }
    fetchAssets();
  };

  const handleDelete = async (asset: any) => {
    const path = asset.url.split("/").pop();
    await supabase.storage.from("media").remove([`${shopId}/${path}`]);
    await supabase.from("media_assets").delete().eq("id", asset.id);
    fetchAssets();
  };

  const filteredAssets = assets.filter(asset =>
    asset.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {showPicker ? "Sélectionner une image" : "Bibliothèque média"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher..."
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            {!showPicker && (
              <div>
                <input
                  type="file"
                  id="file-upload"
                  className="hidden"
                  multiple
                  accept="image/*"
                  onChange={handleUpload}
                />
                <Button onClick={() => document.getElementById("file-upload")?.click()}>
                  <Upload className="mr-2 h-4 w-4" />
                  Ajouter des images
                </Button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {filteredAssets.map((asset) => (
              <div key={asset.id} className="relative group">
                <img
                  src={asset.url}
                  alt={asset.name}
                  className="w-full aspect-square object-cover rounded-lg cursor-pointer"
                  onClick={() => {
                    if (showPicker && onSelectImage) {
                      onSelectImage(asset.url);
                    }
                  }}
                  style={{
              outline: showPicker && onSelectImage ? "2px solid #6366f1" : "none",
              opacity: showPicker && onSelectImage ? 0.9 : 1,
              cursor: showPicker ? "pointer" : "default",
                }}

                />
                {/* Suppression en mode admin */}
                {!showPicker && (
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                    <Button
                      variant="destructive"
                      size="icon"
                      onClick={() => handleDelete(asset)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
                <p className="text-sm truncate mt-1">{asset.name}</p>
                {/* Petit check visuel pour sélection en picker */}
                {showPicker && (
                  <span className="absolute top-2 left-2 bg-white rounded-full p-1">
                    <Check className="w-4 h-4 text-green-600" />
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
