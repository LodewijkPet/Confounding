import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Tijdsafhankelijke exposure — een baselinefoto is geen film",
  description:
    "Interactieve onderwijsmodule over exposurewissels, time-updated persoonstijd en immortal-time bias.",
};

export default function TimeVaryingExposureLayout({ children }: { children: ReactNode }) {
  return children;
}
