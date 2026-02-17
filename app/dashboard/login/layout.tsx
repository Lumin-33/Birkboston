//app/dashboard/login/layout.tsx
import "@/app/globals.css";
import { ThemeProvider } from "next-themes";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { ClientOnly } from "@/components/ClientOnly";

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <div className="min-h-screen bg-gray-50 text-slate-800">
        {/* Toggle facultatif */}
        <div className="fixed top-4 right-4 z-50">
          <ClientOnly>
            <ThemeToggle />
          </ClientOnly>
        </div>

        <div className="flex items-center justify-center min-h-screen">
          {children}
        </div>
      </div>
    </ThemeProvider>
  );
}