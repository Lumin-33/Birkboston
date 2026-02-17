// app/(neutral)/layout.tsx
import { inter, montserrat } from "@/lib/fonts";

export default function NeutralRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${inter.variable} ${montserrat.variable} min-h-screen bg-white text-black font-sans antialiased`}
    >
      {children}
    </div>
  );
}
