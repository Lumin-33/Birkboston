import {
  Menu as IconMenu,
  X as IconX,
  Home as IconDashboard,
  Store as IconStore,
  Package as IconPackage,
  BarChart as IconBarChart,
  ShoppingCart as IconShoppingCart,
  Truck as IconTruck,
  Settings as IconSettings,
  Link as IconLink, // ✅ Ajout Lucide Link
  // … autres icônes si besoin
} from "lucide-react";

// LOGO SVG "GL" MODERNE STYLE AIRCALL
export const Logo = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    width="36"
    height="36"
    viewBox="0 0 36 36"
    fill="none"
    {...props}
  >
    <defs>
      <linearGradient id="aircall-gradient" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
        <stop stopColor="#22E2B6" />
        <stop offset="1" stopColor="#17C8A5" />
      </linearGradient>
      <filter id="glass" x="-5" y="-5" width="46" height="46" filterUnits="userSpaceOnUse">
        <feGaussianBlur stdDeviation="2" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
    <circle cx="18" cy="18" r="16" fill="url(#aircall-gradient)" filter="url(#glass)" opacity="0.95" />
    <text
      x="50%" y="55%" textAnchor="middle" dominantBaseline="middle"
      fontSize="16" fontWeight="bold" fill="#fff" fontFamily="Inter, Arial, sans-serif"
      style={{ letterSpacing: "2px" }}
    >LM</text>
  </svg>
);

export const Icons = {
  menu: IconMenu,
  x: IconX,
  dashboard: IconDashboard,
  store: IconStore,
  package: IconPackage,
  barChart: IconBarChart,
  shoppingCart: IconShoppingCart,
  truck: IconTruck,
  settings: IconSettings,
  link: IconLink,     // ✅ Ici pour plug boutique multiboutique
  logo: Logo,         // Ajoute bien 'logo' ici aussi
};
