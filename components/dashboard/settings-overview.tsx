"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle
} from "@/components/ui/card";
import {
  Tabs, TabsContent, TabsList, TabsTrigger
} from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  Save, Globe, CreditCard, Truck, Eye, EyeOff
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import { useToast } from "@/hooks/use-toast";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type ShopEnvVariable = {
  id: string;
  key: string;
  value: string;
  shop_id: string;
};

type ShopItem = { id: string; name: string; vercel_project_id?: string | null };

const PROVIDERS = [
  { value: "sogecommerce", label: "Sogecommerce" },
  { value: "paypal", label: "PayPal" },
  { value: "applepay", label: "Apple Pay" },
  { value: "stripe", label: "Stripe" },
];

export function SettingsOverview() {
  const { toast } = useToast();

  const [envVars, setEnvVars] = useState<ShopEnvVariable[]>([]);
  const [shops, setShops] = useState<ShopItem[]>([]);
  const [currentShopId, setCurrentShopId] = useState<string | null>(null);

  const [emailConfirmed, setEmailConfirmed] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  const [generalSettings, setGeneralSettings] = useState({
    storeName: "",
    storeEmail: "",
    storePhone: "",
    storeAddress: "",
    storeDescription: "",
    storeDomain: ""
  });

  const [checkoutDescription, setCheckoutDescription] = useState("");
  const [checkoutDescriptionLoading, setCheckoutDescriptionLoading] = useState(false);
  const [checkoutDescriptionSaving, setCheckoutDescriptionSaving] = useState(false);

  // Legacy settings
  const [paymentSettings, setPaymentSettings] = useState({
    sogecommerceMode: "test",
    sogecommerceMerchantId: "",
    sogecommerceSecretKey: ""
  });

  // Providers
  const [providerConfigs, setProviderConfigs] = useState<any[]>([]);
  const [providerLoading, setProviderLoading] = useState(false);
  const [providerEditId, setProviderEditId] = useState<string | null>(null);
  const [providerEditValue, setProviderEditValue] = useState("");

  const [newProvider, setNewProvider] = useState("");
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");

  // Vercel
  const [currentProjectId, setCurrentProjectId] = useState("");
  const [vercelProjects, setVercelProjects] = useState<any[]>([]);
  const [vercelProjectsLoading, setVercelProjectsLoading] = useState(false);
  const [vercelEnv, setVercelEnv] = useState<any[]>([]);
  const [vercelEnvLoading, setVercelEnvLoading] = useState(false);
  const [vercelEnvError, setVercelEnvError] = useState<string | null>(null);
  const [visibleEnvIds, setVisibleEnvIds] = useState<Set<string>>(new Set());
  const [assigningProject, setAssigningProject] = useState(false);

  // MetaPixel
  const [pixelMeta, setPixelMeta] = useState("");
  const [pixelCapiToken, setPixelCapiToken] = useState("");
  const [pixelTestEventCode, setPixelTestEventCode] = useState("");

  const [pixelTiktok, setPixelTiktok] = useState("");

  // Local shop env vars editing
  const [newEnvKey, setNewEnvKey] = useState("");
  const [newEnvValue, setNewEnvValue] = useState("");
  const [editEnvId, setEditEnvId] = useState<string | null>(null);
  const [editEnvValue, setEditEnvValue] = useState("");

  // -----------------------------
  // -----------------------------
  // Load Vercel Projects (like in vercel page)
  // -----------------------------
  useEffect(() => {
    (async () => {
      console.log("🔍 [DEBUG] Loading Vercel projects...");
      setVercelProjectsLoading(true);
      try {
        const res = await fetch("/api/vercel/projects");
        const data = await res.json();
        console.log("✅ [DEBUG] Vercel projects loaded:", data.projects?.map((p: any) => ({ id: p.id, name: p.name })));
        setVercelProjects(data.projects ?? []);
      } catch (error) {
        console.error("❌ [DEBUG] Failed to load Vercel projects:", error);
        setVercelProjects([]);
      } finally {
        setVercelProjectsLoading(false);
      }
    })();
  }, []);

  // -----------------------------
  // Fetch Shop Env Vars
  // -----------------------------
  useEffect(() => {
    if (!currentShopId) return;
    (async () => {
      const { data } = await supabase
        .from("shop_env_variables")
        .select("*")
        .eq("shop_id", currentShopId);
      setEnvVars(data ?? []);
    })();
  }, [currentShopId]);

  // -----------------------------
  // Auto-load Vercel envs when projectId changes
  // -----------------------------
  useEffect(() => {
    console.log("🔍 [DEBUG] currentProjectId changed:", currentProjectId);
    console.log("🔍 [DEBUG] currentProjectId type:", typeof currentProjectId, "isEmpty:", !currentProjectId);
    if (currentProjectId && currentProjectId.trim() !== "") {
      console.log("✅ [DEBUG] Auto-loading Vercel env for project:", currentProjectId);
      loadVercelEnv();
    } else {
      console.log("⚠️ [DEBUG] No projectId or empty string, skipping Vercel env load");
      setVercelEnv([]);
    }
  }, [currentProjectId]);

  // -----------------------------
  // Fetch shops using API route (respects supplier_id)
  // -----------------------------
  useEffect(() => {
    (async () => {
      console.log("🔍 [DEBUG] Fetching shops from /api/dashboard/shops-with-projects");
      try {
        const res = await fetch("/api/dashboard/shops-with-projects", { cache: "no-store" });
        if (!res.ok) {
          console.error("❌ [DEBUG] Failed to fetch shops:", res.status);
          setShops([]);
          return;
        }
        const data = await res.json();
        console.log("✅ [DEBUG] Shops loaded:", data.shops?.map((s: any) => ({ 
          id: s.id, 
          name: s.name, 
          projectId: s.vercel_project_id 
        })));
        setShops(data.shops ?? []);
        if (data.shops && data.shops.length && !currentShopId) {
          setCurrentShopId(data.shops[0].id);
          console.log("🔍 [DEBUG] Auto-selecting first shop:", data.shops[0].id, "with projectId:", data.shops[0].vercel_project_id);
        }
      } catch (error) {
        console.error("❌ [DEBUG] Error fetching shops:", error);
        setShops([]);
      }
    })();
  }, []);

  // -----------------------------
  // Email confirmation
  // -----------------------------
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.auth.getUser();
      if (!error && data?.user) {
        setEmailConfirmed(!!data.user.email_confirmed_at);
      } else {
        setEmailConfirmed(false);
      }
      setLoading(false);
    })();
  }, []);

  // -----------------------------
  // Fetch current shop settings
  // -----------------------------
  useEffect(() => {
    if (!currentShopId) return;

    (async () => {
      console.log("🔍 [DEBUG] Fetching shop data for shopId:", currentShopId);
      const { data } = await supabase
        .from("shops")
        .select("name,email,phone,address,description,settings,facebook_pixel_id,facebook_capi_token,facebook_capi_test_event_code,tiktok_pixel_id,custom_domain,vercel_project_id")
        .eq("id", currentShopId)
        .single();

      if (data) {
        console.log("✅ [DEBUG] Shop data loaded:", { 
          name: data.name, 
          vercel_project_id: data.vercel_project_id,
          vercel_project_id_type: typeof data.vercel_project_id
        });
        
        setGeneralSettings({
          storeName: data.name || "",
          storeEmail: data.email || "",
          storePhone: data.phone || "",
          storeAddress: data.address || "",
          storeDescription: data.description || "",
          storeDomain: data.custom_domain || ""
        });

        setCheckoutDescription(data.settings?.checkout_description || "");

        setPixelMeta(data.facebook_pixel_id || "");
        setPixelCapiToken(data.facebook_capi_token || "");
        setPixelTestEventCode(data.facebook_capi_test_event_code || "");
        setPixelTiktok(data.tiktok_pixel_id || "");

        const projectId = data.vercel_project_id || "";
        console.log("🔍 [DEBUG] Setting currentProjectId to:", projectId, "type:", typeof projectId);
        setCurrentProjectId(projectId);
        
        if (!projectId) {
          console.warn("⚠️ [DEBUG] No vercel_project_id found in database for this shop");
          setVercelEnv([]);
          setVercelEnvError("Aucun projectId Vercel configuré pour cette boutique.");
        }
      } else {
        console.warn("⚠️ [DEBUG] No shop data found for shopId:", currentShopId);
      }
    })();
  }, [currentShopId]);

  // -----------------------------
  // Fetch Provider Configs
  // -----------------------------
  useEffect(() => {
    if (!currentShopId) return;
    (async () => {
      const { data } = await supabase
        .from("provider_configs")
        .select("*")
        .eq("shop_id", currentShopId);
      setProviderConfigs(data ?? []);
    })();
  }, [currentShopId]);

  // -----------------------------
  // SAVE PIXELS
  // -----------------------------
  async function handleSavePixels() {
    if (!currentShopId) return;

    const { error } = await supabase
      .from("shops")
      .update({
        facebook_pixel_id: pixelMeta,
        facebook_capi_token: pixelCapiToken,
        facebook_capi_test_event_code: pixelTestEventCode,
        tiktok_pixel_id: pixelTiktok
      })
      .eq("id", currentShopId);

    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Pixels enregistrés !" });
    }
  }

  // -----------------------------
  // ADD SHOP ENV VAR
  // -----------------------------
  async function handleAddEnv() {
    if (!newEnvKey || !newEnvValue) return;

    const { error } = await supabase.from("shop_env_variables").insert([
      { shop_id: currentShopId, key: newEnvKey, value: newEnvValue }
    ]);

    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
      return;
    }

    setNewEnvKey("");
    setNewEnvValue("");

    const { data } = await supabase
      .from("shop_env_variables")
      .select("*")
      .eq("shop_id", currentShopId);

    setEnvVars(data ?? []);
    toast({ title: "Variable ajoutée !" });
  }

  // -----------------------------
  // EDIT SHOP ENV
  // -----------------------------
  async function handleSaveEnvValue(id: string) {
    const { error } = await supabase
      .from("shop_env_variables")
      .update({ value: editEnvValue })
      .eq("id", id);

    if (!error) {
      setEnvVars(envVars.map(v => v.id === id ? { ...v, value: editEnvValue } : v));
      setEditEnvId(null);
      setEditEnvValue("");
      toast({ title: "Modifié !" });
    }
  }

  async function handleDeleteEnv(id: string) {
    if (!confirm("Supprimer cette variable ?")) return;

    await supabase.from("shop_env_variables").delete().eq("id", id);
    setEnvVars(envVars.filter(v => v.id !== id));
  }

  // -----------------------------
  // SAVE GENERAL SETTINGS
  // -----------------------------
  async function handleSaveGeneralSettings() {
    if (!currentShopId) return;

    await supabase.from("shops").update({
      name: generalSettings.storeName,
      email: generalSettings.storeEmail,
      phone: generalSettings.storePhone,
      address: generalSettings.storeAddress,
      description: generalSettings.storeDescription,
      custom_domain: generalSettings.storeDomain
    }).eq("id", currentShopId);

    toast({ title: "Paramètres généraux enregistrés !" });
  }

  // -----------------------------
  // SAVE CHECKOUT DESCRIPTION
  // -----------------------------
  async function handleSaveCheckoutDescription(e: React.FormEvent) {
    e.preventDefault();
    if (!currentShopId) return;

    setCheckoutDescriptionSaving(true);

    const { error } = await supabase
      .from("shops")
      .update({
        settings: {
          ...(await (async () => {
            const { data } = await supabase
              .from("shops")
              .select("settings")
              .eq("id", currentShopId)
              .single();
            return data?.settings || {};
          })()),
          checkout_description: checkoutDescription
        }
      })
      .eq("id", currentShopId);

    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Description enregistrée !" });
    }

    setCheckoutDescriptionSaving(false);
  }

  // -----------------------------
  // SYNC TO VERCEL
  // -----------------------------
  async function handleSyncToVercel() {
    if (!currentShopId || !currentProjectId) {
      toast({
        title: "Erreur",
        description: "Aucun shopId ou projectId détecté.",
        variant: "destructive"
      });
      return;
    }

    console.log(">>> SYNC REQ :", { shopId: currentShopId, projectId: currentProjectId });

    const res = await fetch("/api/vercel/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopId: currentShopId,
        projectId: currentProjectId, // CORRIGÉ
      })
    });

    const txt = await res.text();
    console.log(">>> SYNC RES :", res.status, txt);
  }

  // -----------------------------
  // LOAD VERCEL ENV
  // -----------------------------
  async function loadVercelEnv() {
    if (!currentProjectId) {
      console.warn("⚠️ [DEBUG] No projectId, skipping Vercel env load");
      setVercelEnvError("Aucun projectId configuré pour cette boutique.");
      return;
    }

    console.log("🚀 [DEBUG] Loading Vercel env for projectId:", currentProjectId);
    setVercelEnvLoading(true);
    setVercelEnvError(null);

    try {
      const res = await fetch(`/api/vercel/env/${currentProjectId}`);
      const json = await res.json();

      console.log("📦 [DEBUG] Vercel API response:", {
        status: res.status,
        ok: res.ok,
        envCount: json.envs?.length || 0
      });

      if (!res.ok) {
        const errorMsg = json.error || "Impossible de charger les variables";
        console.error("❌ [DEBUG] Vercel env load error:", json);
        setVercelEnvError(errorMsg);
        setVercelEnv([]);
        return;
      }

      const envs = json.envs ?? [];
      console.log("✅ [DEBUG] Loaded", envs.length, "Vercel env variables");
      setVercelEnv(envs);
      setVercelEnvError(null);
      
    } catch (error: any) {
      const errorMsg = error.message || "Erreur réseau";
      console.error("❌ [DEBUG] Network error loading Vercel env:", error);
      setVercelEnvError(errorMsg);
      setVercelEnv([]);
    } finally {
      setVercelEnvLoading(false);
    }
  }

  // -----------------------------
  // Handlers divers
  // -----------------------------
  const handleGeneralChange = (e: any) => {
    const { name, value } = e.target;
    setGeneralSettings({ ...generalSettings, [name]: value });
  };

  const handlePaymentChange = (e: any) => {
    const { name, value } = e.target;
    setPaymentSettings({ ...paymentSettings, [name]: value });
  };

  if (loading || !currentShopId)
    return <p className="text-sm text-muted-foreground">Chargement des paramètres...</p>;
return (
  <div className="space-y-6">
    {/* Message d’explication */}
    <div className="bg-blue-50 text-blue-900 p-4 rounded text-sm mb-2">
      Pour créer une nouvelle boutique, utilisez l’onglet{" "}
      <Link
        href="/dashboard/shops/connect"
        className="underline font-semibold text-[#13C49B] hover:text-[#109882]"
      >
        Pluguer une boutique
      </Link>.
    </div>

    {emailConfirmed === false && (
      <div className="bg-yellow-100 text-yellow-900 p-4 rounded text-sm">
        ⚠️ Votre email n’est pas encore vérifié.
      </div>
    )}

    <div>
      <h2 className="text-3xl font-bold">Paramètres</h2>
      <p className="text-muted-foreground">Configurez votre boutique selon vos besoins.</p>
    </div>

    {/* Sélecteur boutique */}
    <div className="max-w-xs mb-4">
      <Label>Boutique sélectionnée</Label>
      <Select value={currentShopId} onValueChange={setCurrentShopId}>
        <SelectTrigger>
          <SelectValue placeholder="Sélectionner une boutique" />
        </SelectTrigger>
        <SelectContent>
          {shops.map(shop => (
            <SelectItem key={shop.id} value={shop.id}>
              {shop.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>

    <Tabs defaultValue="general" className="space-y-4">
      <TabsList className="grid grid-cols-2 md:grid-cols-9">
        <TabsTrigger value="general">Général</TabsTrigger>
        <TabsTrigger value="payments">Paiements</TabsTrigger>
        <TabsTrigger value="shipping">Livraison</TabsTrigger>
        <TabsTrigger value="taxes">Taxes</TabsTrigger>
        <TabsTrigger value="emails">Emails</TabsTrigger>
        <TabsTrigger value="notifications">Notifications</TabsTrigger>
        <TabsTrigger value="users">Utilisateurs</TabsTrigger>
        <TabsTrigger value="security">Sécurité</TabsTrigger>
        <TabsTrigger value="variables">Variables</TabsTrigger>
      </TabsList>

      {/* ===================== GENERAL ===================== */}
      <TabsContent value="general">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" /> Général
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            <div>
              <Label>Nom de la boutique</Label>
              <Input
                name="storeName"
                value={generalSettings.storeName}
                onChange={handleGeneralChange}
              />
            </div>

            <div>
              <Label>Email</Label>
              <Input
                name="storeEmail"
                type="email"
                value={generalSettings.storeEmail}
                onChange={handleGeneralChange}
              />
            </div>

            <div>
              <Label>Téléphone</Label>
              <Input
                name="storePhone"
                value={generalSettings.storePhone}
                onChange={handleGeneralChange}
              />
            </div>

            <div>
              <Label>Adresse</Label>
              <Input
                name="storeAddress"
                value={generalSettings.storeAddress}
                onChange={handleGeneralChange}
              />
            </div>

            <div>
              <Label>Description</Label>
              <Textarea
                name="storeDescription"
                value={generalSettings.storeDescription}
                onChange={handleGeneralChange}
              />
            </div>
          </CardContent>

          <CardFooter>
            <Button className="ml-auto" onClick={handleSaveGeneralSettings}>
              <Save className="mr-2 h-4 w-4" /> Enregistrer
            </Button>
          </CardFooter>
        </Card>
      </TabsContent>

      {/* ===================== PAYMENTS ===================== */}
      <TabsContent value="payments">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" /> Paiements
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            <Label>Mode</Label>
            <Select
              value={paymentSettings.sogecommerceMode}
              onValueChange={value =>
                setPaymentSettings({ ...paymentSettings, sogecommerceMode: value })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Mode de paiement" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="test">Test</SelectItem>
                <SelectItem value="production">Production</SelectItem>
              </SelectContent>
            </Select>

            <Label>ID Marchand</Label>
            <Input
              name="sogecommerceMerchantId"
              value={paymentSettings.sogecommerceMerchantId}
              onChange={handlePaymentChange}
            />

            <Label>Clé secrète</Label>
            <Input
              type="password"
              name="sogecommerceSecretKey"
              value={paymentSettings.sogecommerceSecretKey}
              onChange={handlePaymentChange}
            />
          </CardContent>
        </Card>
      </TabsContent>

      {/* ===================== SHIPPING ===================== */}
      <TabsContent value="shipping">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5" /> Livraison
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Livraison gratuite</Label>
              <Switch defaultChecked />
            </div>

            <div className="flex items-center justify-between">
              <Label>Retrait</Label>
              <Switch defaultChecked />
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      {/* ===================== VARIABLES + VERCEL ===================== */}
      <TabsContent value="variables">
        <Card>
          <CardHeader>
            <CardTitle>Variables d’environnement</CardTitle>
          </CardHeader>

          <CardContent className="space-y-10">
            {/* VERCEL PROJECT SELECTION */}
            <div className="space-y-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-semibold text-lg">Projet Vercel</h3>
              
              <div>
                <Label>Sélectionner un projet Vercel</Label>
                <Select value={currentProjectId} onValueChange={setCurrentProjectId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un projet..." />
                  </SelectTrigger>
                  <SelectContent>
                    {vercelProjects.length === 0 && !vercelProjectsLoading && (
                      <SelectItem value="_empty" disabled>
                        Aucun projet trouvé
                      </SelectItem>
                    )}
                    {vercelProjects.map((project: any) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {currentProjectId && (
                <Button 
                  size="sm" 
                  onClick={async () => {
                    if (currentShopId) {
                      console.log("💾 [DEBUG] Assigning projectId to shop:", currentProjectId);
                      setAssigningProject(true);
                      try {
                        const res = await fetch("/api/dashboard/assign-project", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            shopId: currentShopId,
                            vercelProjectId: currentProjectId
                          })
                        });
                        const data = await res.json();
                        if (res.ok) {
                          console.log("✅ [DEBUG] Project assigned successfully:", data.shop);
                          setShops(shops.map(s => s.id === currentShopId ? { ...s, vercel_project_id: currentProjectId } : s));
                          toast({ title: "Projet Vercel assigné!" });
                        } else {
                          console.error("❌ [DEBUG] Failed to assign project:", data.error);
                          toast({ title: "Erreur", description: data.error, variant: "destructive" });
                        }
                      } catch (error: any) {
                        console.error("❌ [DEBUG] Error assigning project:", error);
                        toast({ title: "Erreur", description: error.message, variant: "destructive" });
                      } finally {
                        setAssigningProject(false);
                      }
                    }
                  }}
                  disabled={assigningProject}
                >
                  {assigningProject ? "⏳ Assignation..." : "💾 Assigner ce projet"}
                </Button>
              )}
            </div>

            {/* META ADS */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Meta Ads</h3>

              <div>
                <Label>Pixel Meta</Label>
                <Input
                  value={pixelMeta}
                  onChange={e => setPixelMeta(e.target.value)}
                />
              </div>

              <div>
                <Label>Token CAPI</Label>
                <Input
                  type="password"
                  value={pixelCapiToken}
                  onChange={e => setPixelCapiToken(e.target.value)}
                />
              </div>

              <div>
                <Label>Test Event Code</Label>
                <Input
                  value={pixelTestEventCode}
                  onChange={e => setPixelTestEventCode(e.target.value)}
                />
              </div>
            </div>

            {/* TIKTOK */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">TikTok Ads</h3>

              <Label>Pixel TikTok</Label>
              <Input
                value={pixelTiktok}
                onChange={e => setPixelTiktok(e.target.value)}
              />
            </div>

            {/* DOMAIN */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Configuration Domaine</h3>

              <div>
                <Label>Domaine boutique</Label>
                <Input
                  value={generalSettings.storeDomain}
                  onChange={e =>
                    setGeneralSettings({
                      ...generalSettings,
                      storeDomain: e.target.value
                    })
                  }
                />
              </div>
            </div>

            {/* LOCAL ENV VARS */}
            <div className="rounded-md border p-4 bg-muted space-y-3">
              <h3 className="font-medium text-sm">Variables personnalisées</h3>

              <div className="space-y-3">
                {envVars.map(v => (
                  <div key={v.id} className="flex items-center gap-2">
                    <Input className="w-40 font-mono" value={v.key} readOnly />

                    {editEnvId === v.id ? (
                      <>
                        <Input
                          className="w-60"
                          value={editEnvValue}
                          onChange={e => setEditEnvValue(e.target.value)}
                        />
                        <Button size="sm" onClick={() => handleSaveEnvValue(v.id)}>
                          OK
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setEditEnvId(null)}>
                          Annuler
                        </Button>
                      </>
                    ) : (
                      <>
                        <Input
                          type="password"
                          className="w-60"
                          value={v.value}
                          readOnly
                        />
                        <Button size="sm" variant="outline" onClick={() => {
                          setEditEnvId(v.id);
                          setEditEnvValue(v.value);
                        }}>
                          Modifier
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleDeleteEnv(v.id)}>
                          Suppr
                        </Button>
                      </>
                    )}
                  </div>
                ))}
              </div>

              <div className="border rounded-md p-4">
                <h4 className="font-medium mb-2">Ajouter une variable</h4>
                <div className="flex gap-2">
                  <Input
                    placeholder="NOM_VARIABLE"
                    value={newEnvKey}
                    onChange={e => setNewEnvKey(e.target.value)}
                  />
                  <Input
                    placeholder="Valeur"
                    value={newEnvValue}
                    onChange={e => setNewEnvValue(e.target.value)}
                  />
                  <Button onClick={handleAddEnv}>Ajouter</Button>
                </div>
              </div>

              {/* SYNC TO VERCEL */}
              <div className="pt-4">
                <Button className="w-full" variant="secondary" onClick={handleSyncToVercel}>
                  🚀 Synchroniser avec Vercel
                </Button>
              </div>

              {/* AFFICHAGE DES VARIABLES VERCEL */}
              <div className="mt-10 border rounded-md p-4 bg-slate-50">
                <h3 className="font-semibold mb-3">Variables actuelles sur Vercel</h3>

                {/* Debug info */}
                <div className="mb-3 p-2 bg-blue-50 border border-blue-200 rounded text-xs">
                  <p><strong>Project ID:</strong> {currentProjectId || "(non configuré)"}</p>
                  <p><strong>Variables chargées:</strong> {vercelEnv.length}</p>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="mb-3"
                  onClick={loadVercelEnv}
                  disabled={vercelEnvLoading || !currentProjectId}
                >
                  {vercelEnvLoading ? "⏳ Chargement..." : "🔄 Rafraîchir"}
                </Button>

                {vercelEnvError && (
                  <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">
                    ❌ {vercelEnvError}
                  </div>
                )}

                {!currentProjectId && (
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
                    ⚠️ Aucun Project ID Vercel configuré pour cette boutique. 
                    Veuillez d'abord déployer votre boutique sur Vercel.
                  </div>
                )}

                {vercelEnvLoading && (
                  <p className="text-sm text-muted-foreground animate-pulse">Chargement des variables...</p>
                )}

                {!vercelEnvLoading && vercelEnv.length === 0 && currentProjectId && !vercelEnvError && (
                  <p className="text-xs text-muted-foreground">Aucune variable trouvée pour ce projet.</p>
                )}

                <div className="space-y-2 overflow-x-auto">
                  {vercelEnv.map(env => (
                    <div key={env.id} className="flex items-center justify-between p-3 bg-white border rounded gap-3 min-w-max">
                      <div className="flex-shrink-0">
                        <span className="font-mono font-semibold text-sm break-all max-w-xs">{env.key}</span>
                        {env.target && (
                          <span className="ml-2 text-xs text-muted-foreground">({env.target.join(", ")})</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <code className="font-mono text-sm bg-gray-100 px-2 py-1 rounded max-w-sm overflow-x-auto block">
                          {visibleEnvIds.has(env.id) ? env.value : "••••••••••"}
                        </code>
                        <button
                          onClick={() => {
                            const newVisible = new Set(visibleEnvIds);
                            if (newVisible.has(env.id)) {
                              newVisible.delete(env.id);
                            } else {
                              newVisible.add(env.id);
                            }
                            setVisibleEnvIds(newVisible);
                          }}
                          className="p-1 hover:bg-gray-100 rounded flex-shrink-0"
                          title={visibleEnvIds.has(env.id) ? "Masquer" : "Afficher"}
                        >
                          {visibleEnvIds.has(env.id) ? (
                            <Eye className="h-4 w-4 text-gray-600" />
                          ) : (
                            <EyeOff className="h-4 w-4 text-gray-600" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>

          <CardFooter>
            <Button className="ml-auto" onClick={handleSavePixels}>
              <Save className="mr-2 h-4 w-4" /> Enregistrer toutes les variables
            </Button>
          </CardFooter>
        </Card>
      </TabsContent>
    </Tabs>
  </div>
);
}
