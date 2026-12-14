"use client";

import type { ReactNode } from "react";
import { MicrofrontendControl, EventStream, SystemOverview } from "./ControlCenter";
import { EcosystemProvider } from "./ecosystem";
import { ComponentInspector, ContractInspector, ErrorSimulator, PerformanceMonitor, ResponsiveInspector, ThemeSync } from "./Modules";

export const COCKPIT_MODULES = [
  { id: "overview", label: "System Overview", note: "Estado real de host y microfrontends" },
  { id: "control", label: "Microfrontend Control Center", note: "Handshake, eventos, fallos y recuperación" },
  { id: "events", label: "Event Stream", note: "Todos los mensajes, con filtros y búsqueda" },
  { id: "contracts", label: "Contract Inspector", note: "Valida JSON con los validadores de producción" },
  { id: "theme", label: "Theme Synchronization", note: "Host frente a lo que cada frame aplicó" },
  { id: "performance", label: "Performance Monitor", note: "Métricas de esta pestaña" },
  { id: "errors", label: "Error Simulator", note: "Fallos controlados y aislamiento" },
  { id: "components", label: "Component Inspector", note: "Piezas marcadas y modo de inspección" },
  { id: "responsive", label: "Responsive Inspector", note: "Viewport, breakpoint y puntero" },
  { id: "architecture", label: "Architecture Explorer", note: "Dependencias reales entre workspaces" },
  { id: "quality", label: "Quality Center", note: "Último informe de pruebas ejecutadas" },
] as const;

type ModuleId = (typeof COCKPIT_MODULES)[number]["id"];

function Module({ id, children, tag }: { id: ModuleId; children: ReactNode; tag: "live" | "build" | "mixed" }) {
  const meta = COCKPIT_MODULES.find((m) => m.id === id)!;
  const n = COCKPIT_MODULES.indexOf(meta) + 1;
  const tags = { live: "Datos en vivo", build: "Datos del build", mixed: "En vivo + simulaciones rotuladas" };
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="scroll-mt-24 border-t border-border py-10" data-component={`Cockpit/${meta.label} · components/cockpit`}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-subtle-foreground">{String(n).padStart(2, "0")}</p>
          <h2 id={`${id}-t`} className="text-xl font-semibold text-foreground">{meta.label}</h2>
          <p className="text-sm text-muted-foreground">{meta.note}</p>
        </div>
        <span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[0.6875rem] text-muted-foreground">{tags[tag]}</span>
      </header>
      {children}
    </section>
  );
}

/**
 * Cockpit de ingeniería. Los módulos de build (arquitectura, calidad) llegan renderizados
 * desde el servidor como `slots`; el resto observa el navegador y los puentes reales.
 */
export function Cockpit({ architecture, quality }: { architecture: ReactNode; quality: ReactNode }) {
  return (
    <EcosystemProvider>
      <div className="grid gap-8 lg:grid-cols-12">
        <nav aria-label="Módulos del Cockpit" className="lg:col-span-3">
          <ol className="grid gap-0.5 lg:sticky lg:top-20">
            {COCKPIT_MODULES.map((m, i) => (
              <li key={m.id}>
                <a href={`#${m.id}`} className="flex min-h-9 items-center gap-3 rounded-md px-2 text-sm text-muted-foreground hover:bg-surface-2 hover:text-foreground">
                  <span className="font-mono text-[0.6875rem] text-subtle-foreground">{String(i + 1).padStart(2, "0")}</span>
                  {m.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="min-w-0 lg:col-span-9">
          <Module id="overview" tag="live"><SystemOverview /></Module>
          <Module id="control" tag="mixed"><MicrofrontendControl /></Module>
          <Module id="events" tag="live"><EventStream /></Module>
          <Module id="contracts" tag="live"><ContractInspector /></Module>
          <Module id="theme" tag="live"><ThemeSync /></Module>
          <Module id="performance" tag="live"><PerformanceMonitor /></Module>
          <Module id="errors" tag="live"><ErrorSimulator /></Module>
          <Module id="components" tag="live"><ComponentInspector /></Module>
          <Module id="responsive" tag="live"><ResponsiveInspector /></Module>
          <Module id="architecture" tag="build">{architecture}</Module>
          <Module id="quality" tag="build">{quality}</Module>
        </div>
      </div>
    </EcosystemProvider>
  );
}
