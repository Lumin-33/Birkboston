// app/(plain)/layout.tsx
import { inter, montserrat } from "@/lib/fonts";

export default function PlainLayout({ children }: { children: React.ReactNode }) {
  // Aucune navbar/footer ici, juste un wrapper pour les variables de police
  return (
    <div className={`${inter.variable} ${montserrat.variable} font-sans antialiased`}>
      {children}
    </div>
  );
}
