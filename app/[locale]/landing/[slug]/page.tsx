// 📁 app/[locale]/landing/[slug]/page.tsx
import { redirect } from "next/navigation";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: { slug: string } }) {
  const headersList = headers();
  const userAgent = (await headersList).get("user-agent") || "";

  const botsRegex = /(bot|facebook|google|pinterest|crawler|slack|telegram|linkedin|whatsapp|ads|preview|meta|embed|fetch)/i;

  if (botsRegex.test(userAgent)) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center text-center px-4 bg-white">
        <div>
          <h1 className="text-2xl font-bold">👜 Sacs en cuir de luxe</h1>
          <p className="text-muted-foreground mt-2">
            Stock ultra limité, profitez de nos offres exclusives !
          </p>
        </div>
      </div>
    );
  }

  redirect("/fr/products");
}
