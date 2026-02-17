// app/(preview)/[locale]/layout.tsx
export const dynamic = "force-dynamic";
export const revalidate = 0;

import { inter, montserrat } from "@/lib/fonts";

// ✅ Nested layout: NO <html>/<body> here.
// This prevents the server/client markup mismatch.
export default function PreviewLocaleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${inter.variable} ${montserrat.variable} font-sans antialiased min-h-dvh bg-white`}>
      {children}
    </div>
  );
}
