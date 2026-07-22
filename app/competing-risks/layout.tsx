import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Competing risks — niet ieder overlijden is hetzelfde event",
  description:
    "Een interactieve onderwijsroute over cumulatieve incidentie, competing events en de overschatting door 1 − Kaplan-Meier.",
};

export default function CompetingRisksLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
