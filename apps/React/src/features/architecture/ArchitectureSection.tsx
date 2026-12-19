import { useState } from "react";
import { useHost } from "../../host/context";
import { Card } from "../../shared/ui/Card";
import { SectionHeader } from "../../shared/ui/DemoFrame";
import { buildTree, NOTES, renderTree } from "./file-tree";

/**
 * Las claves del glob son los archivos reales de src/ en el momento del build: el árbol no
 * se mantiene a mano. Cada archivo es un import diferido `?raw` (se descarga al abrirlo).
 */
const SOURCES = import.meta.glob<string>("/src/**/*.{ts,tsx,css}", { query: "?raw", import: "default" });
const LINES = renderTree(buildTree(Object.keys(SOURCES)));

const LAYERS: [string, string][] = [
  ["host/", "Único punto de contacto con el host: connectToHost (con navegación propia del frame y migas en ROUTE), reportInteraction y reportError expuestos por Context. Las features no conocen postMessage."],
  ["lab/", "Shell del laboratorio: manifiesto de navegación (única fuente del mapa, las migas, la búsqueda y las secciones declaradas al host), router por hash y vistas de inicio, área, demo y ruta inexistente."],
  ["shared/", "UI (Tabs, Controls, DemoFrame, CodeViewer), hooks genéricos y utilidades puras. No importa nada de features/."],
  ["features/<lab>/", "Cada laboratorio: componentes, lógica de dominio pura (reducers, esquemas, cálculo de ventana) y adaptadores (store, servicio simulado). Una feature no importa de otra."],
  ["App.tsx", "Barra superior, mapa lateral (panel en móvil), búsqueda y la vista de la ruta actual. Cada demo es un chunk React.lazy con su Error Boundary y Suspense."],
];

const TESTS: [string, string][] = [
  ["Unitarias (sin DOM)", "virtual-range.ts, cart.ts (reducer, selectores y validación del estado restaurado), retry.ts con temporizadores falsos, esquema de alta; manifiesto, router y búsqueda del laboratorio."],
  ["Hooks y componentes", "useForm con validación remota (un solo paso para avanzar; sin red si hay errores síncronos); Popover (listeners estables, Escape y retorno del foco); shell (migas, mapa, búsqueda y ruta inexistente); onboarding (invitación, pausa y continuación, navegación por pasos, centro de recorridos, pasos desactivados) y configuración (herencia, sobrescritura, alcance de sesión, datos corruptos)."],
  ["Contenido de los recorridos", "Cada paso apunta a una ruta canónica existente y cada ancla (data-tour, id o aria-label) está en el código: src/lab/onboarding.test.tsx."],
  ["Contrato", "Mensajes con el host (ROUTE con ruta y migas, NAVIGATE con path): cubiertos por las pruebas de packages/contracts."],
  ["E2E", "Navegación del laboratorio dentro del host y en su dominio, en escritorio y móvil (e2e/src/react-lab.mjs); recorridos, configuración y editor en escritorio, tableta y móvil, en su dominio y en el host (e2e/src/react-onboarding.mjs)."],
];

export default function ArchitectureSection() {
  const { reportInteraction } = useHost();
  const [open, setOpen] = useState<{ path: string; code: string | null } | null>(null);

  const show = async (path: string) => {
    setOpen({ path, code: null });
    reportInteraction("architecture-open-file", path.replace(/^\/src\//, ""));
    const code = await SOURCES[path]?.();
    setOpen((cur) => (cur?.path === path ? { path, code: code ?? "" } : cur));
  };

  return (
    <div className="grid gap-10">
      <SectionHeader eyebrow="Arquitectura" title="Organización por feature">
        Árbol generado en el build con <code>import.meta.glob</code> sobre <code>src/</code>: refleja los {Object.keys(SOURCES).length} archivos que
        componen esta app. Selecciona un archivo para ver su contenido.
      </SectionHeader>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <nav aria-label="Archivos de src" className="pf-code max-h-[36rem] overflow-auto">
          <ul className="m-0 list-none p-0 text-xs leading-6">
            {LINES.map((l) => {
              const note = NOTES[l.rel];
              return (
                <li key={l.rel || "root"} className="whitespace-pre">
                  {l.file ? (
                    <button
                      type="button"
                      onClick={() => show(l.file!)}
                      aria-current={open?.path === l.file ? "true" : undefined}
                      className={`whitespace-pre rounded-sm text-left hover:underline ${open?.path === l.file ? "bg-primary-soft text-foreground" : "text-foreground"}`}
                    >
                      {l.text}
                    </button>
                  ) : (
                    <span className="text-foreground">{l.text}</span>
                  )}
                  {note ? <span className="text-muted-foreground">{`  # ${note}`}</span> : null}
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="min-w-0">
          {open ? (
            <>
              <p className="mb-2 break-all font-mono text-xs text-muted-foreground">{open.path.slice(1)}</p>
              {open.code === null ? (
                <div role="status" aria-label="Cargando archivo" className="pf-skeleton h-64" />
              ) : (
                <pre tabIndex={0} className="pf-code max-h-[36rem] overflow-auto text-xs">
                  <code>{open.code}</code>
                </pre>
              )}
            </>
          ) : (
            <p className="rounded-md border border-dashed border-border-strong p-4 text-sm text-muted-foreground">Ningún archivo seleccionado.</p>
          )}
        </div>
      </div>

      <section aria-labelledby="arch-layers" className="grid gap-3">
        <h2 id="arch-layers" className="text-xl font-semibold text-foreground">
          Responsabilidades y dependencias
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          {LAYERS.map(([t, d]) => (
            <Card key={t}>
              <h3 className="font-mono text-sm text-foreground">{t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{d}</p>
            </Card>
          ))}
        </div>
        <pre tabIndex={0} className="pf-code text-xs">{`features/*  ──►  shared/*  ──►  react, APIs del navegador
features/*  ──►  host/context (useHost)  ──►  @portfolio/contracts
lab/*       ──►  features/* (React.lazy por demo, declaradas en el manifiesto)
App.tsx     ──►  lab/*`}</pre>
      </section>

      <section aria-labelledby="arch-types" className="grid gap-3">
        <h2 id="arch-types" className="text-xl font-semibold text-foreground">
          Tipos compartidos y adaptadores
        </h2>
        <ul className="grid gap-2 text-sm text-foreground">
          <li>
            <code>Resolved</code> (inicio, área, demo o ruta inexistente) se obtiene del manifiesto: las migas, el título del documento y la ruta que recibe el host salen de la misma resolución.
          </li>
          <li>
            Los formularios derivan sus tipos del esquema (<code>Input&lt;Shape&gt;</code>, <code>Output&lt;Shape&gt;</code>); no hay interfaces duplicadas.
          </li>
          <li>
            Adaptadores: <code>createStore</code> (sessionStorage + BroadcastChannel), <code>fake-service.ts</code> (red simulada) y <code>HostProvider</code>{" "}
            (postMessage). Cambiar cualquiera no afecta a los componentes que los consumen.
          </li>
        </ul>
      </section>

      <section aria-labelledby="arch-tests" className="grid gap-3">
        <h2 id="arch-tests" className="text-xl font-semibold text-foreground">
          Estrategia de pruebas
        </h2>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Vitest con jsdom y Testing Library (<code>pnpm --filter @portfolio/react test</code>), además de <code>tsc -b</code> (strict,{" "}
          <code>noUncheckedIndexedAccess</code>) y ESLint con las reglas del React Compiler. Lo que cubren hoy las pruebas:
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <tbody>
              {TESTS.map(([k, v]) => (
                <tr key={k} className="border-b border-border align-top">
                  <th scope="row" className="py-2 pr-4 font-medium text-foreground">
                    {k}
                  </th>
                  <td className="py-2 text-muted-foreground">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
