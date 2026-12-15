import type { LayoutId } from "@portfolio/contracts";

/**
 * Contrato de una estrategia de composición. El contenido (packages/content) es el mismo
 * para las seis; cada estrategia decide estructura de navegación, columnas, hero, ubicación
 * del contenido secundario, presentación de proyectos y densidad.
 *
 * Dos niveles de implementación (ver docs/architecture/LAYOUT_STRATEGIES.md):
 *  - Shell (todas las rutas): CSS sobre `html[data-layout]`. El atributo lo fija el script
 *    sin destello antes del primer pintado y `<main>` nunca cambia de posición en el árbol
 *    de React, así que cambiar de layout no remonta páginas ni destruye el estado de los
 *    laboratorios.
 *  - Portada: `composition` indica qué componente compone la página de inicio. `sections`
 *    reutiliza las secciones del servidor; el resto son composiciones propias, cargadas bajo
 *    demanda sólo cuando el visitante las elige.
 */
export type LayoutStrategy = {
  id: LayoutId;
  index: string;
  label: string;
  /** Una línea: qué cambia estructuralmente. */
  summary: string;
  navigation: "horizontal" | "sidebar" | "capsule" | "index-overlay" | "dual-bar" | "floating-chapters" | "paths" | "profile-column" | "custom";
  columns: string;
  hero: string;
  secondary: string;
  projects: "featured-list" | "list" | "grid" | "index" | "table" | "chapters" | "custom";
  density: "comfortable" | "compact" | "spacious";
  /** `custom`: la portada la elige el visitante (`settings.home`). */
  composition: "sections" | "bento" | "minimal" | "corporate" | "immersive" | "custom";
  /** Esquema para la miniatura del selector: áreas de una rejilla 4×3. */
  thumbnail: readonly string[];
};

export const LAYOUT_STRATEGIES: readonly LayoutStrategy[] = [
  {
    id: "editorial",
    index: "A",
    label: "Editorial",
    summary: "Hero tipográfico amplio, navegación horizontal y secciones asimétricas con espacio negativo.",
    navigation: "horizontal",
    columns: "4 / 8 asimétricas por sección",
    hero: "Nombre a gran escala, enunciado y mapa del stack",
    secondary: "Dentro de cada sección, en la columna estrecha",
    projects: "featured-list",
    density: "comfortable",
    composition: "sections",
    thumbnail: ["nav nav nav nav", "hero hero hero side", "a a b b"],
  },
  {
    id: "workspace",
    index: "B",
    label: "Sidebar Workspace",
    summary: "Barra lateral persistente con navegación jerárquica, contenido central y panel contextual.",
    navigation: "sidebar",
    columns: "Sidebar · contenido · panel auxiliar",
    hero: "Compacto: identidad y accesos, sin escena",
    secondary: "Panel derecho contextual por ruta (≥ 1280 px)",
    projects: "list",
    density: "compact",
    composition: "sections",
    thumbnail: ["nav main main aux", "nav main main aux", "nav main main aux"],
  },
  {
    id: "bento",
    index: "C",
    label: "Modern Bento",
    summary: "Rejilla modular de tarjetas con proporciones según importancia y superficies diferenciadas.",
    navigation: "capsule",
    columns: "Rejilla de 12 columnas con teselas de 3 a 8",
    hero: "Tesela de identidad dentro de la rejilla",
    secondary: "Teselas propias (contacto, stack, estado)",
    projects: "grid",
    density: "comfortable",
    composition: "bento",
    thumbnail: ["a a b c", "a a d d", "e f f g"],
  },
  {
    id: "minimal",
    index: "D",
    label: "Clean Minimal",
    summary: "Tipografía protagonista, navegación discreta en índice y pocos elementos simultáneos.",
    navigation: "index-overlay",
    columns: "Una columna de lectura (≈ 42 rem)",
    hero: "Nombre y una frase; nada más",
    secondary: "Enlaces de texto al final",
    projects: "index",
    density: "spacious",
    composition: "minimal",
    thumbnail: [". t t .", ". t t .", ". l l ."],
  },
  {
    id: "corporate",
    index: "E",
    label: "Classic Corporate",
    summary: "Barra institucional, navegación convencional, secciones numeradas y fichas para selección.",
    navigation: "dual-bar",
    columns: "Índice lateral · contenido (3 / 9)",
    hero: "Banda con resumen profesional y datos de ficha",
    secondary: "Ficha de candidato y tabla de proyectos",
    projects: "table",
    density: "compact",
    composition: "corporate",
    thumbnail: ["bar bar bar bar", "toc main main main", "toc main main main"],
  },
  {
    id: "immersive",
    index: "F",
    label: "Immersive",
    summary: "Capítulos a pantalla completa, navegación flotante compacta y transiciones controladas.",
    navigation: "floating-chapters",
    columns: "Un capítulo por pantalla",
    hero: "Escena a pantalla completa",
    secondary: "Índice de capítulos flotante",
    projects: "chapters",
    density: "spacious",
    composition: "immersive",
    thumbnail: ["h h h h", "h h h h", ". n n ."],
  },
  {
    id: "terminal",
    index: "G",
    label: "Terminal",
    summary: "Estética de consola para lectores técnicos: monoespaciada, bordes rectos y navegación como rutas.",
    navigation: "paths",
    columns: "Las de cada página, con reglas discontinuas",
    hero: "Nombre como línea de comando",
    secondary: "Igual que Editorial",
    projects: "list",
    density: "compact",
    composition: "sections",
    thumbnail: ["p p p p", "t t t .", "u u . ."],
  },
  {
    id: "split",
    index: "H",
    label: "Split Profile",
    summary: "Identidad fija a la izquierda (nombre, rol, contacto y rutas) y contenido desplazable a la derecha.",
    navigation: "profile-column",
    columns: "Perfil fijo · contenido (≥ 1024 px)",
    hero: "El perfil ya está siempre a la vista",
    secondary: "Contacto y CV en la columna de perfil",
    projects: "list",
    density: "comfortable",
    composition: "sections",
    thumbnail: ["id main main main", "id main main main", "id main main main"],
  },
  {
    id: "custom",
    index: "★",
    label: "Personalizado",
    summary: "Compón el tuyo: navegación, cabecera, portada y ancho, combinando piezas de las demás estrategias.",
    navigation: "custom",
    columns: "Según la navegación elegida",
    hero: "Según la portada elegida",
    secondary: "Según la navegación elegida",
    projects: "custom",
    density: "comfortable",
    composition: "custom",
    thumbnail: ["a b b b", "a c c d", "a c c d"],
  },
] as const;

export const LAYOUT_BY_ID = Object.fromEntries(LAYOUT_STRATEGIES.map((l) => [l.id, l])) as Record<LayoutId, LayoutStrategy>;
