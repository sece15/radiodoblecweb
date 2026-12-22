import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Programas de radio online de Perú",
  description:
    "Conoce los programas de Radio Doble C: Hits and Beats, L-Mental, INPOPULAR y Lado C. Radio online independiente de Perú para Sudamérica, en vivo 24/7.",
  alternates: { canonical: "/programas" },
  openGraph: {
    title: "Programas | Radio Doble C",
    description: "Hits and Beats, L-Mental, INPOPULAR y Lado C: los programas de autor de Radio Doble C.",
    url: "/programas",
    type: "website",
  },
};

const programs = [
  {
    name: "Hits and Beats",
    host: "JS",
    schedule: "Viernes 23:00-00:00",
    description:
      "Documental sonoro sobre la vida, la música, las historias y el legado de los bateristas que transformaron nuestra manera de escuchar.",
  },
  {
    name: "L-Mental",
    host: "Gerardo La Seka B. Gallardo",
    schedule: "Viernes 21:00-22:00",
    description:
      "Enigmas, personajes controversiales, psicología, curiosidad y misterio, con rock, reggae y ska.",
  },
  {
    name: "INPOPULAR",
    host: "Bony",
    schedule: "Sábados 20:00-21:00",
    description:
      "Independencia creativa: conversaciones sobre darle voz a tus ideas y construir proyectos con identidad propia.",
  },
  {
    name: "Lado C",
    host: "Marx y Anthony",
    schedule: "Sábados 17:00-18:30",
    description:
      "Conversación de discos, puntuaciones a discografías, batallas de álbumes y concursos.",
  },
];

export default function ProgramasPage() {
  return (
    <main style={{ maxWidth: 980, margin: "0 auto", padding: "48px 20px 140px" }}>
      <p style={{ fontWeight: 900, letterSpacing: "0.08em" }}>RADIO DOBLE C - PERÚ - SUDAMÉRICA</p>
      <h1 style={{ fontSize: "clamp(2rem, 6vw, 4rem)", lineHeight: 1.05 }}>
        Programas de Radio Doble C
      </h1>
      <p style={{ fontSize: "1.1rem", lineHeight: 1.7 }}>
        Radio Doble C es una radio online independiente que transmite en vivo las 24 horas
        desde Perú para Sudamérica y el mundo. Estos son sus programas de autor; todos los
        horarios están en hora de Perú (America/Lima).
      </p>
      <div style={{ display: "grid", gap: 18, marginTop: 32 }}>
        {programs.map((program) => (
          <article
            key={program.name}
            style={{ border: "3px solid currentColor", padding: 22 }}
          >
            <h2 style={{ marginTop: 0 }}>{program.name}</h2>
            <p>
              <strong>Conducción:</strong> {program.host} - <strong>Horario:</strong> {program.schedule}
            </p>
            <p style={{ lineHeight: 1.7 }}>{program.description}</p>
          </article>
        ))}
      </div>
      <p style={{ marginTop: 32, lineHeight: 1.8 }}>
        <Link href="/">Escuchar Radio Doble C en vivo</Link> -{" "}
        <Link href="/horarios">Ver la guía completa de horarios</Link> -{" "}
        <Link href="/radio-online-peru">Radio online de Perú y Sudamérica</Link>
      </p>
    </main>
  );
}
