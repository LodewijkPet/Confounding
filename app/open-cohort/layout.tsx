import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Open cohort — wanneer begint iemands tijd?",
  description:
    "Een interactieve delayed-entrymodule over instroom, risk sets, person-time en kalendertijd versus tijd sinds inclusie.",
};

export default function OpenCohortLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
