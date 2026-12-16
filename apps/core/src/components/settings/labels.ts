import type { PortfolioSettings, SettingKey } from "@portfolio/contracts";

/** Etiquetas y descripción de cada valor admitido por el esquema (contracts/settings.ts). */
export const LABELS: { [K in Exclude<SettingKey, "layout">]: { title: string; help?: string; options: Record<PortfolioSettings[K], string> } } = {
  width: { title: "Ancho del contenido", options: { contained: "Contenido (76 rem)", wide: "Amplio (96 rem)" } },
  nav: { title: "Navegación", options: { top: "Barra superior", sidebar: "Barra lateral", index: "Índice desplegable", floating: "Cápsula flotante" } },
  header: { title: "Cabecera", help: "Con navegación superior o índice.", options: { solid: "Sólida", capsule: "Cápsula", institutional: "Institucional" } },
  home: { title: "Portada", options: { sections: "Secciones", bento: "Bento", minimal: "Mínima", corporate: "Corporativa", immersive: "Capítulos" } },
  sidebar: { title: "Barra lateral", help: "Workspace o Personalizado con navegación lateral.", options: { fixed: "Expandida", collapsed: "Plegada (raíl)" } },
  aux: { title: "Panel auxiliar", help: "Panel contextual a la derecha (Workspace, ≥ 1280 px).", options: { on: "Visible", off: "Oculto" } },
  projects: { title: "Distribución de proyectos", options: { auto: "Según layout", list: "Lista", grid: "Rejilla" } },
  experience: { title: "Presentación de la experiencia", options: { auto: "Según layout", timeline: "Línea de tiempo completa", compact: "Compacta" } },
  font: { title: "Tipografía", options: { geist: "Geist", serif: "Serif del sistema", system: "Sans del sistema", mono: "Monoespaciada" } },
  density: { title: "Densidad", options: { compact: "Compacta", comfortable: "Cómoda", spacious: "Amplia" } },
  radius: { title: "Radio de componentes", options: { square: "Recto", soft: "Suave", round: "Redondeado" } },
  shadow: { title: "Sombras", options: { flat: "Sin sombra", soft: "Suaves", deep: "Marcadas" } },
  motion: { title: "Animaciones", options: { off: "Desactivadas", fast: "Rápidas", normal: "Normales", slow: "Lentas" } },
  effects: { title: "Efectos visuales", help: "Sutiles (por defecto): foco bajo el puntero. Completos: además retícula, luz ambiental y desencriptado de títulos.", options: { none: "Ninguno", subtle: "Sutiles", full: "Completos" } },
  ambient: { title: "Fondo ambiental", help: "Detrás del contenido; no cambia la estructura ni el contraste del texto.", options: { none: "Ninguno", gradient: "Degradado", bubbles: "Burbujas", aurora: "Aurora" } },
  accent: { title: "Detalles", options: { none: "Ninguno", gradient: "Titulares en degradado", glow: "Halo en tarjetas" } },
  reduceMotion: { title: "Movimiento reducido", options: { system: "Según el sistema", always: "Siempre" } },
  contrast: { title: "Contraste", options: { standard: "Estándar (AA)", high: "Alto" } },
  textScale: { title: "Tamaño de texto", options: { "90": "90 %", "100": "100 %", "112": "112 %", "125": "125 %" } },
  focus: { title: "Indicador de foco", options: { standard: "Estándar", enhanced: "Reforzado" } },
  transitions: { title: "Transiciones de página y tema", options: { on: "Activadas", off: "Desactivadas" } },
  diagrams: { title: "Diagramas", options: { animated: "Animados", static: "Estáticos" } },
  inspect: { title: "Modo de inspección técnica", help: "Muestra el componente y el archivo de cada pieza marcada.", options: { off: "Desactivado", on: "Activado" } },
  reading: { title: "Modo lectura", help: "Sin decoración, interlineado amplio y líneas de ≤ 70 caracteres.", options: { off: "Desactivado", on: "Activado" } },
};
