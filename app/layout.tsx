import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Grijs Gebied — zie confounding ontstaan",
  description:
    "Bouw een synthetische cohortstudie en zie hoe leeftijd een verband tussen grijs haar en sterfte veroorzaakt.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="nl">
      <body>{children}</body>
    </html>
  );
}
