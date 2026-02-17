"use client";

import { useEffect, useState } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import Image from "next/image";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { createSogecommerceFormToken } from "@/lib/payment/sogecommerce";
import { useCheckout } from "@/components/checkout/checkout-provider"; // PATCH

export function ProductGrid({ shopId }: { shopId: string }) {
  const [products, setProducts] = useState<any[]>([]);
  const supabase = createClientComponentClient();

  // PATCH : dynamique !
  const { orderTrackingId, customerInfo, customerEmail } = useCheckout();

  useEffect(() => {
    async function fetchProducts() {
      const { data } = await supabase
        .from("products")
        .select("*")
        .eq("shop_id", shopId)
        .eq("isActive", true);

      setProducts(data || []);
    }

    fetchProducts();
  }, [shopId]);

  const handleBuyNow = async (product: any) => {
    try {
      const orderId = `ORD-${Date.now()}`;
      const formToken = await createSogecommerceFormToken(
        orderId,
        orderTrackingId,
        product.price,
        {
         email: customerEmail || "",
          ...(customerInfo || {})
        }
      );

      const { KR } = window as any;
      KR.setFormConfig({
        formToken: formToken,
        "kr-language": "fr-FR",
      });

      KR.onSubmit((event: any) => {
        if (event.status === "SUCCESS") {
          window.location.href = "/merci";
        } else {
          console.error("Erreur de paiement:", event);
        }
      });

      KR.openForm();
    } catch (error) {
      console.error("Erreur lors de l'initialisation du paiement:", error);
    }
  };
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
      {products.map((product) => (
        <Card key={product.id} className="group">
          <div className="relative aspect-square overflow-hidden">
            <Image
              src={product.images[0]}
              alt={product.name}
              fill
              className="object-cover transition-transform group-hover:scale-105"
            />
          </div>

          <CardContent className="p-4">
            <h3 className="font-medium">{product.name}</h3>
            <p className="text-lg font-bold mt-2">
              {product.price.toFixed(2)} €
            </p>
          </CardContent>

          <CardFooter className="p-4 pt-0">
            <Button
              onClick={() => handleBuyNow(product)}
              className="w-full"
              disabled={product.stock === 0}
            >
              Acheter maintenant
            </Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
