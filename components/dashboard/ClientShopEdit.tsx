"use client";

import dynamic from "next/dynamic";
import type { Shop } from "@/app/dashboard/shops/[slug]/edit/page";

// On importe dynamiquement la modale (ssr: false)
const ShopEditModal = dynamic(
  () => import("@/components/dashboard/ShopEditForm"),
  { ssr: false }
);

export default function ClientShopEdit({
  shop,
}: {
  shop: Shop;
}) {
  return (
    <ShopEditModal
      shop={shop}
      isOpen={true}
      onClose={() => {
        // Redirection vers l’overview
        window.location.href = "/dashboard/shops";
      }}
    />
  );
}
