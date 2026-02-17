// app/[locale]/[shop]/events/[slug]/page.tsx

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-2">Événement</h1>
        <p className="text-gray-500">Détails de l'événement indisponibles pour le moment.</p>
      </div>
    </div>
  );
}
