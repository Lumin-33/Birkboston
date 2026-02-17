"use client";

import EventUploadForm from "@/components/dashboard/events/EventUploadForm";
import EventsTable from "@/components/dashboard/events/EventsTable";
import { useEffect, useState } from "react";

export default function EventsDashboardPage() {
  const [hasShop, setHasShop] = useState<boolean>(true);
  useEffect(() => {
    fetch("/api/shops").then(r=>r.json()).then(arr=>{
      setHasShop(Array.isArray(arr) && arr.length>0);
    });
  }, []);

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Événements</h1>
      {!hasShop && (
        <div className="mb-4 text-amber-700 bg-amber-50 border border-amber-200 rounded p-3">
          ⚠️ Crée d’abord une boutique dans <strong>Dashboard &gt; Shops</strong>.
        </div>
      )}
      <EventUploadForm />
      <EventsTable />
    </div>
  );
}
