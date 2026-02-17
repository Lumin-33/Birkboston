/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAccess = async () => {
      try {
        await new Promise((r) => setTimeout(r, 200));
        const res = await fetch("/api/check-admin", { credentials: "include" });
        if (res.status !== 200) {
          router.push("/dashboard/login"); // ajuste si ton login est ailleurs
        } else {
          setLoading(false);
        }
      } catch (error) {
        router.push("/dashboard/login");
      }
    };
    checkAccess();
  }, []);

  if (loading) return <div>Chargement...</div>;
  return <>{children}</>;
}

export default RequireAdmin;
// Optionnel: on l’exporte aussi en nommé pour éviter les erreurs d’import à l’avenir
export { RequireAdmin };