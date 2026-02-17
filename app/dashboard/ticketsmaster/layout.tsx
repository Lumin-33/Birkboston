// app/dashboard/freshmode/layout.tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Billeterie Concert | Billets & Reservation Place Concerts",
    template: "%s · billeterie Concert",
  },
  description:
    "Billets de concerts, réservation de place en ligne, eTicket, choix sur plan et tarifs officiels.",
  openGraph: {
    title: "Billeterie Concert | Billets & Reservation Place Concerts",
    description:
      "Billets de concerts, réservation de place en ligne, eTicket, choix sur plan et tarifs officiels.",
    siteName: "TicketsMaster",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Billeterie Concert | Billets & Reservation Place Concerts",
    description:
      "Billets de concerts, réservation de place en ligne, eTicket, choix sur plan et tarifs officiels.",
  },
};

export default function TicketsmasterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Pas d'enrobage spécifique : on veut juste les métas pour tout /dashboard/freshmode/*
  return <>{children}</>;
}
