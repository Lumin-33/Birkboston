"use client";
import {NextIntlClientProvider} from "next-intl";

export function Providers({children, locale, messages, timeZone = "Europe/Paris"}: {
  children: React.ReactNode; locale: string; messages: any; timeZone?: string;
}) {
  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone={timeZone}>
      {children}
    </NextIntlClientProvider>
  );
}
