export const dynamic = "force-dynamic";

import RequireAdmin from "@/components/auth/RequireAdmin"; // ✅ import par défaut
import LeadsPageClient from "./pageClient";

export default function LeadsPage() {
  return (
    <RequireAdmin>
      <LeadsPageClient />
    </RequireAdmin>
  );
}