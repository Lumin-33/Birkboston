    // components/ui/ShopLogo.tsx

interface ShopLogoProps {
  shop: {
    id: string;
    name: string;
    slug?: string;
    logo_url?: string;
  };
  size?: number;
}

export default function ShopLogo({ shop, size = 28 }: ShopLogoProps) {
  const logoSrc =
    shop.logo_url ||
    `/images/logo-${shop.slug || shop.name.toLowerCase().replace(/\s/g, "-")}.png`;

  return (
    <img
      src={logoSrc}
      alt={shop.name}
      width={size}
      height={size}
      className="rounded-full shadow-sm object-cover border border-[#c2eedb] bg-white"
      style={{ background: "#fff" }}
      onError={e => { e.currentTarget.src = "/logo.png"; }}
    />
  );
}
