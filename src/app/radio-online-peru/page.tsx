import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Radio online de Perú y Sudamérica en vivo 24/7",
  description:
    "Radio Doble C es una radio online independiente de Perú para Sudamérica: rock, punk, indie, lo-fi, hip hop y programas de autor en vivo las 24 horas.",
  alternates: { canonical: "/radio-online-peru" },
  openGraph: {
    title: "Radio online de Perú y Sudamérica | Radio Doble C",
    description:
      "Escucha en vivo 24/7 una radio independiente peruana con programas de autor y música alternativa.",
    url: "/radio-online-peru",
    type: "website",
  },
};

export default function RadioOnlinePeruPage() {
  return (
    <main style={{ maxWidth: 980, margin: "0 auto", padding: "48px 20px 140px", lineHeight: 1.75 }}>
      <p style={{ fontWeight: 900, letterSpacing: "0.08em" }}>RADIO DOBLE C - RADIODOBLEC.COM</p>
      <h1 style={{ fontSize: "clamp(2rem, 6vw, 4rem)", lineHeight: 1.05 }}>
        Radio online de Perú y Sudamérica, en vivo 24/7
      </h1>
      <p style={{ fontSize: "1.12rem" }}>
        <strong>Radio Doble C</strong> es una estación de radio online independiente de Perú
        que transmite las 24 horas para Sudamérica, Latinoamérica y oyentes de habla hispana
        en todo el mundo. Su programación combina rock, punk, indie, lo-fi, hip hop, música
        alternativa y programas de autor.
      </p>
      <h2>Qué hace distinta a Radio Doble C</h2>
      <ul>
        <li>Señal en vivo continua, sin depender de una frecuencia FM.</li>
        <li>Programas propios: Hits and Beats y Lado C.</li>
        <li>
          En diciembre de 2026 estamos de vacaciones: suena AutoDJ 24/7 y volvemos en enero
          de 2027 con Hits and Beats y Lado C.
        </li>
        <li>Identidad underground y comunitaria, con estética punk-zine.</li>
        <li>Reproductor web para celular y computadora, sin instalar aplicaciones.</li>
        <li>Horarios publicados en hora de Perú (America/Lima).</li>
      </ul>
      <h2>Preguntas frecuentes</h2>
      <h3>¿Cómo escuchar Radio Doble C en vivo?</h3>
      <p>
        Entra a la <Link href="/">página principal de Radio Doble C</Link> y presiona
        reproducir. Puedes escucharla desde el celular o la computadora.
      </p>
      <h3>¿Qué música transmite?</h3>
      <p>
        Rock alternativo y subterráneo, punk, indie latinoamericano, lo-fi, hip hop, reggae,
        ska y selecciones especiales según cada programa.
      </p>
      <h3>¿Dónde veo los horarios?</h3>
      <p>
        En la <Link href="/horarios">guía de horarios</Link> y en la página de{" "}
        <Link href="/programas">programas de Radio Doble C</Link>.
      </p>
      <h3>¿Radio Doble C es una emisora FM?</h3>
      <p>
        No. Esta Radio Doble C, en radiodoblec.com, es una radio online independiente. No debe
        confundirse con emisoras FM que usan un nombre parecido.
      </p>
    </main>
  );
}
