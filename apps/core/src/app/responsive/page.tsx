import type { Metadata } from "next";
import { projects } from "@portfolio/content";
import { DeviceLab } from "@/components/responsive/DeviceLab";
import { Chapter, PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Responsive Lab",
  description: "Laboratorio de dispositivos: el portafolio real renderizado en smartphone, tablet, laptop, desktop y TV, con redimensionado en vivo.",
  alternates: { canonical: "/responsive" },
};

/** Páginas que se pueden previsualizar. /responsive se excluye para evitar recursión. */
const ROUTES = [
  { path: "/", label: "Inicio" },
  { path: "/projects", label: "Proyectos" },
  { path: `/projects/${projects.find((p) => p.kind === "portfolio")?.id ?? ""}`, label: "Proyecto · ecosistema" },
  { path: "/engineering/backend", label: "Backend · recorrido de una petición" },
  { path: "/engineering/oracle", label: "Oracle · PL/SQL" },
  { path: "/engineering/mongodb", label: "MongoDB" },
  { path: "/settings", label: "Configuración" },
  { path: "/architecture", label: "Arquitectura" },
  { path: "/lab/react", label: "Laboratorio React (microfrontend)" },
  { path: "/cv", label: "CV" },
];

const OBSERVE = [
  { what: "Nombre del hero", how: "Tipografía fluida con clamp(): llena 320 px sin desbordar y se detiene en 8,5 rem." },
  { what: "Navegación", how: "Por debajo de lg (1024 px) pasa a un menú con foco gestionado y Escape; el selector de tema permanece visible siempre." },
  { what: "Proyectos", how: "Las filas editoriales apilan índice, contenido y acción; los capítulos pasan de columna fija a chips desplazables." },
  { what: "Diagramas", how: "Los nuevos se construyen en HTML: la cadena de capas es vertical en móvil y horizontal desde md." },
  { what: "Tablas", how: "Por debajo de sm cada fila se convierte en una tarjeta; la cabecera visual se oculta, la semántica se conserva." },
  { what: "Microfrontends", how: "El iframe ajusta su altura con RESIZE y el bus de mensajes se pliega bajo el contenido." },
];

export default function ResponsivePage() {
  return (
    <div className="container-pf py-10 sm:py-14">
      <PageHeader
        crumbs={[{ href: "/", label: "Inicio" }, { label: "Responsive Lab" }]}
        eyebrow="Responsive Lab · Experiencia por dispositivo"
        title={
          <>
            La misma experiencia, <em className="font-display font-normal italic text-primary-ink">en cada pantalla.</em>
          </>
        }
        intro={<p>No son capturas: es el sitio real, cargado con el viewport exacto de cada dispositivo. Cambia de dispositivo, rota o arrastra la esquina y observa cómo se reorganiza.</p>}
      />

      <div className="mt-12">
        <DeviceLab routes={ROUTES} />
      </div>

      <div className="mt-20 grid gap-16">
        <Chapter id="observar" index="01" title="Qué observar">
          <dl className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
            {OBSERVE.map((o) => (
              <div key={o.what} className="bg-surface p-5">
                <dt className="font-semibold text-foreground">{o.what}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{o.how}</dd>
              </div>
            ))}
          </dl>
        </Chapter>
        <Chapter id="validacion" index="02" title="Cómo se valida">
          <ul className="grid gap-3 text-foreground">
            <li className="rounded-md border border-border bg-surface p-4">
              <span className="font-mono text-xs text-muted-foreground">e2e/src/integration.mjs --home</span>
              <p className="mt-1">Barrido automático sin desbordamiento horizontal en 320, 375, 390, 430, 768, 1024, 1440 y 1920 px para todas las rutas del sitio.</p>
            </li>
            <li className="rounded-md border border-border bg-surface p-4">
              <span className="font-mono text-xs text-muted-foreground">e2e/src/a11y.mjs</span>
              <p className="mt-1">Auditoría axe-core (WCAG 2.2 A/AA) del host y de los cuatro microfrontends en cada paleta, en modo claro y oscuro.</p>
            </li>
            <li className="rounded-md border border-border bg-surface p-4">
              <span className="font-mono text-xs text-muted-foreground">packages/design-tokens/test/contrast.test.mjs</span>
              <p className="mt-1">Contraste AA de cada par texto/fondo en las 16 combinaciones de paleta y modo, calculado desde tokens.css.</p>
            </li>
          </ul>
        </Chapter>
      </div>
    </div>
  );
}
