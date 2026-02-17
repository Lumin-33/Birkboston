import Link from "next/link";

type Props = {
  locale: string;
};

export default function AdminDashboard({ locale }: Props) {
  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Tableau de bord Admin</h1>
      <ul className="space-y-4">
        <li>
          <Link href={`/${locale}/dashboard/orders`} className="text-blue-600 hover:underline">
            Gestion des commandes
          </Link>
        </li>
        <li>
          <Link href={`/${locale}/dashboard/products`} className="text-blue-600 hover:underline">
            Gestion des produits
          </Link>
        </li>
        <li>
          <Link href={`/${locale}/dashboard/settings`} className="text-blue-600 hover:underline">
            Paramètres de la boutique
          </Link>
        </li>
      </ul>
    </div>
  );
}