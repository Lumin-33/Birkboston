"use client";

import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Form, FormControl, FormField, FormItem,
  FormLabel, FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from "@/components/ui/tabs";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import { Save, Eye, Plus, X } from "lucide-react";

const navLinkSchema = z.object({
  label: z.string().min(1, "Obligatoire"),
  href: z.string().min(1, "Obligatoire"),
});

const shopSettingsSchema = z.object({
  name: z.string().min(2),
  slug: z.string()
    .min(2)
    .regex(/^[a-z0-9-]+$/, "Minuscules, chiffres et tirets"),
  template: z.enum(["default", "modern", "minimal"]),
  settings: z.object({
    colors: z.object({
      primary: z.string(),
      background: z.string(),
      text: z.string(),
      accent: z.string(),
    }),
    typography: z.object({
      fontFamily: z.string(),
      headingFontFamily: z.string(),
    }),
    navbar: z.object({
      logoUrl: z.string().url("URL invalide"),
      cartItemCount: z.number().min(0),
      navLinks: z.array(navLinkSchema).min(1),
    }),
  }),
});

type ShopSettingsValues = z.infer<typeof shopSettingsSchema>;

export function ShopSettings({ shop }: { shop: any }) {
  const [previewTemplate, setPreviewTemplate] = useState(shop.template);
  const supabase = createClientComponentClient();

  const form = useForm<ShopSettingsValues>({
    resolver: zodResolver(shopSettingsSchema),
    defaultValues: {
      name: shop.name,
      slug: shop.slug,
      template: shop.template || "default",
      settings: {
        colors: shop.settings.colors,
        typography: shop.settings.typography,
        navbar: {
          logoUrl: shop.settings.navbar.logoUrl,
          cartItemCount: shop.settings.navbar.cartItemCount,
          navLinks: shop.settings.navbar.navLinks,
        },
      },
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "settings.navbar.navLinks",
  });

  const onSubmit = async (data: ShopSettingsValues) => {
    const { error } = await supabase
      .from("shops")
      .update({ ...data, settings: data.settings })
      .eq("id", shop.id);
    if (error) console.error(error);
    else window.location.reload();
  };

  return (
    <Tabs defaultValue="general">
      <TabsList>
        <TabsTrigger value="general">Général</TabsTrigger>
        <TabsTrigger value="appearance">Apparence</TabsTrigger>
        <TabsTrigger value="typography">Typographie</TabsTrigger>
        <TabsTrigger value="navbar">Navigation</TabsTrigger>
      </TabsList>

      {/* … les contenus GENERAL / APPEARANCE / TYPOGRAPHY identiques … */}

      <TabsContent value="navbar">
        <Card>
          <CardHeader>
            <CardTitle>Barre de navigation</CardTitle>
            <CardDescription>Logo, liens et panier</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Logo URL */}
                <FormField
                  control={form.control}
                  name="settings.navbar.logoUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>URL du logo</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="https://cdn.monsite.com/logo.svg" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Cart count */}
                <FormField
                  control={form.control}
                  name="settings.navbar.cartItemCount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre d’articles</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} min={0} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Nav links */}
                <div>
                  <FormLabel>Liens du menu</FormLabel>
                  {fields.map((item, idx) => (
                    <div key={item.id} className="flex items-center gap-2 mb-2">
                      <FormControl>
                        <Input
                          placeholder="Label"
                          {...form.register(`settings.navbar.navLinks.${idx}.label` as const)}
                        />
                      </FormControl>
                      <FormControl>
                        <Input
                          placeholder="href"
                          {...form.register(`settings.navbar.navLinks.${idx}.href` as const)}
                        />
                      </FormControl>
                      <Button variant="ghost" size="icon" onClick={() => remove(idx)}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button variant="outline" size="sm" onClick={() => append({ label: "", href: "" })}>
                    <Plus className="mr-2 h-4 w-4" /> Ajouter un lien
                  </Button>
                </div>

                <div className="flex justify-end">
                  <Button variant="outline" onClick={() => window.open(`/shop/${shop.slug}`, "_blank")}>
                    <Eye className="mr-2 h-4 w-4" /> Voir la boutique
                  </Button>
                  <Button type="submit" className="ml-2">
                    <Save className="mr-2 h-4 w-4" /> Enregistrer
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
