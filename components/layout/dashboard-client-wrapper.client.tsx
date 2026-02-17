// components/layout/dashboard-client-wrapper.client.tsx
'use client';

import { ThemeProvider } from "@/components/theme/theme-provider";
import { PageTitleProvider } from "@/components/dashboard/page-title-provider";
import DashboardLayout from "@/components/layout/dashboard-layout";

type Props = {
  children: React.ReactNode;
  locale: string;
};

export default function DashboardClientWrapper({ children, locale }: Props) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light">
      <PageTitleProvider>
        <DashboardLayout locale={locale}>
          {children}
        </DashboardLayout>
      </PageTitleProvider>
    </ThemeProvider>
  );
}