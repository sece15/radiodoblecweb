import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Horarios y programación en vivo",
  description:
    "Guía de horarios de Radio Doble C en hora de Perú (America/Lima): Hits and Beats, L-Mental, INPOPULAR, Lado C y la programación musical 24/7.",
  alternates: { canonical: "/horarios" },
  openGraph: {
    title: "Horarios y programación | Radio Doble C",
    description:
      "Consulta la programación semanal de Radio Doble C en hora de Perú (America/Lima).",
    url: "/horarios",
    type: "website",
  },
};

export default function HorariosLayout({ children }: { children: ReactNode }) {
  return children;
}
