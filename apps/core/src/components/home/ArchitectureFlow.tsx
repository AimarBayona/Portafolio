"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Arrow } from "@/components/ui";
import { prefersReducedMotion } from "@/lib/motion";

type Node = {
  name: string;
  tech: string;
  /** Especialidad o participación, según el CV. */
  role: "Especialidad" | "Participación" | "Origen" | "Destino";
  responsibility: string;
  /** Contrato hacia el siguiente nodo. */
  contract?: string;
  /** Criterio, sólo cuando el CV lo respalda. */
  criterion?: string;
};

/**
 * Recorrido de una solución corporativa, de la interfaz a los datos y a otros sistemas.
 * Responsabilidades y criterios tomados del CV; el orden lineal es una simplificación
 * conceptual. Sin nombres, datos ni sistemas de clientes.
 */
const NODES: Node[] = [
  { name: "Usuario", tech: "Navegador, escritorio y móvil", role: "Origen", responsibility: "Completa formularios, consulta contenido y ejecuta procesos de negocio.", contract: "HTTPS" },
  {
    name: "Frontend",
    tech: "React · Next.js · TypeScript · Form.io · Prismic",
    role: "Especialidad",
    responsibility: "Aplicaciones con arquitectura modular, componentes reutilizables y Atomic Design; formularios Form.io y contenido Prismic integrados con servicios y flujos de negocio.",
    contract: "REST · JSON",
    criterion: "Componentes, funcionalidades y procesos compartidos en SDKs y librerías internas, en lugar de reimplementarlos en cada aplicación.",
  },
  {
    name: "Servicios",
    tech: "Java · Spring Boot · Node.js",
    role: "Participación",
    responsibility: "Servicios y lógica de negocio; integración de APIs REST.",
    contract: "SQL · PL/SQL · consultas MongoDB",
  },
  { name: "Datos", tech: "Oracle · PL/SQL · MongoDB", role: "Participación", responsibility: "Consultas, lógica y mantenimiento de información empresarial.", contract: "Cambio confirmado · mensaje" },
  {
    name: "Integración",
    tech: "Service Bus · APIs REST",
    role: "Participación",
    responsibility: "Sincronización e integración entre múltiples cores y sistemas.",
    contract: "Mensajería asíncrona",
    criterion: "Consistencia en el intercambio de información y continuidad de los procesos.",
  },
  { name: "Otros sistemas", tech: "Cores corporativos", role: "Destino", responsibility: "Reciben la información sincronizada y continúan sus propios procesos." },
];

const STEP_MS = 2400;

/**
 * Flujo de arquitectura interactivo. Se recorre solo una vez al entrar en pantalla (nunca en
 * bucle, nunca con movimiento reducido) y a mano en cualquier momento. Sólo transform y opacity.
 */
export function ArchitectureFlow() {
  const [active, setActive] = useState(1);
  const [playing, setPlaying] = useState(false);
  const root = useRef<HTMLElement>(null);
  const played = useRef(false);
  const titleId = useId();
  const panelId = useId();

  // Recorrido automático: una sola vez, cuando la figura es visible.
  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !played.current) {
          played.current = true;
          setActive(0);
          setPlaying(true);
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || active >= NODES.length - 1) return;
    const t = window.setTimeout(() => {
      const next = active + 1;
      setActive(next);
      if (next >= NODES.length - 1) setPlaying(false);
    }, STEP_MS);
    return () => window.clearTimeout(t);
  }, [playing, active]);

  const choose = (i: number) => {
    setPlaying(false);
    setActive(i);
  };

  const togglePlay = () => {
    if (playing) return setPlaying(false);
    if (active >= NODES.length - 1) setActive(0);
    setPlaying(true);
  };

  const node = NODES[active]!;
  const progress = active / (NODES.length - 1);

  return (
    <figure
      ref={root}
      className="arch-flow rounded-lg border border-border bg-surface p-4 shadow-md sm:p-5"
      aria-labelledby={titleId}
      data-component="ArchitectureFlow · components/home/ArchitectureFlow.tsx"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
        <span id={titleId} className="eyebrow">
          De la interfaz a los datos
        </span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[0.6875rem] text-subtle-foreground" aria-hidden="true">
            {active + 1}/{NODES.length}
          </span>
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? "Pausar el recorrido" : "Recorrer el flujo paso a paso"}
            data-tip={playing ? "Pausar" : "Recorrer"}
            data-tip-align="end"
            className="grid size-9 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="currentColor">
              {playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4.5 2.8v10.4L13 8z" />}
            </svg>
          </button>
        </div>
      </div>

      <ol className="relative mt-3 grid gap-1" aria-label="Capas del recorrido">
        <span aria-hidden="true" className="absolute bottom-5 left-[0.6875rem] top-5 w-px bg-border" />
        <span
          aria-hidden="true"
          className="absolute bottom-5 left-[0.6875rem] top-5 w-px origin-top bg-primary transition-transform duration-[var(--motion-slow)] ease-emphasized"
          style={{ transform: `scaleY(${progress})` }}
        />
        {NODES.map((n, i) => {
          const current = i === active;
          const done = i < active;
          return (
            <li key={n.name} className="relative">
              <button
                type="button"
                onClick={() => choose(i)}
                aria-current={current ? "step" : undefined}
                aria-controls={panelId}
                className={`group/n flex min-h-11 w-full items-center gap-3 rounded-md py-1 pr-2 text-left transition-colors duration-200 ${current ? "bg-primary-soft" : "hover:bg-surface-2"}`}
              >
                <span
                  aria-hidden="true"
                  className={`relative z-10 grid size-[1.375rem] shrink-0 place-items-center rounded-full border font-mono text-[0.625rem] transition-[transform,background-color,border-color,color] duration-300 ease-emphasized ${
                    current
                      ? "scale-110 border-primary bg-primary text-primary-foreground"
                      : done
                        ? "border-primary bg-surface text-primary-ink"
                        : "border-border-strong bg-surface text-muted-foreground"
                  }`}
                >
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className={`text-sm font-semibold ${current ? "text-foreground" : "text-foreground/90"}`}>{n.name}</span>
                    <span className={`font-mono text-[0.625rem] uppercase tracking-wider ${n.role === "Especialidad" ? "text-primary-ink" : "text-subtle-foreground"}`}>{n.role}</span>
                  </span>
                  <span className="block truncate text-xs text-muted-foreground" title={n.tech}>
                    {n.tech}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div id={panelId} aria-live={playing ? "off" : "polite"} className="mt-3 min-h-[9.5rem] rounded-md border border-border bg-surface-2/60 p-3.5">
        <div key={active} className="arch-flow-detail grid gap-2 text-[0.8125rem] leading-relaxed">
          <p className="text-foreground">
            <span className="font-semibold">{node.name}.</span> {node.responsibility}
          </p>
          {node.criterion ? (
            <p className="text-muted-foreground">
              <span className="eyebrow mr-1.5 inline">Criterio</span>
              {node.criterion}
            </p>
          ) : null}
          {node.contract ? (
            <p className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
              <span className="eyebrow inline">Contrato</span>
              <span className="rounded-sm border border-border bg-surface px-1.5 py-0.5 font-mono text-[0.6875rem] text-foreground">{node.contract}</span>
              <Arrow className="size-3" />
              <span>{NODES[active + 1]?.name}</span>
            </p>
          ) : null}
        </div>
      </div>

      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-subtle-foreground">
        <span>Recorrido conceptual a partir del CV, sin datos de clientes.</span>
        <Link href="/engineering#ciclo-e2e" className="link-draw text-foreground">
          Mapa completo <span aria-hidden="true">→</span>
        </Link>
      </figcaption>
    </figure>
  );
}
