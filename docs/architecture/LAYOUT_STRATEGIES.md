# Estrategias de composición (layouts)

Decisión: [ADR-007](../decisions/README.md). Código: `apps/core/src/config/layouts.ts`, `apps/core/src/app/shell.css`, `apps/core/src/components/home/compositions/`.

## Contrato

```ts
type LayoutStrategy = {
  id: LayoutId;            // "editorial" | "workspace" | "bento" | "minimal" | "corporate" | "immersive"
  label: string;
  summary: string;
  navigation: string;      // cómo se navega (cabecera, barra lateral, índice, cápsula flotante…)
  columns: string;
  hero: string;
  secondary: string;
  projects: string;
  density: string;
  composition: "sections" | "bento" | "minimal" | "corporate" | "immersive"; // qué portada usa
  thumbnail: string[];     // grid-template-areas de la miniatura del selector
};
```

`LayoutId` y el resto de preferencias viven en `@portfolio/contracts` (`settings.ts`) porque el script previo al pintado y el validador de importación los necesitan sin depender de Next.js.

## Composiciones

| id | Navegación | Portada | Uso previsto |
|----|------------|---------|--------------|
| editorial | Cabecera con índice desplegable | Secciones del servidor (por defecto) | Lectura completa del perfil |
| workspace | Barra lateral jerárquica (≥ lg), panel de contexto (≥ 1280 px, opcional) | Secciones del servidor con hero compacto | Recorrido por laboratorios y Cockpit |
| bento | Cabecera en cápsula | `BentoHome`: rejilla de 12 columnas | Visión general en una pantalla |
| minimal | Índice superpuesto | `MinimalHome`: una columna | Lectura sin distracciones |
| corporate | Barra de datos de contacto + navegación en mayúsculas | `CorporateHome`: ficha, índice numerado y tablas | Revisión formal (selección de personal) |
| immersive | Cápsula flotante, sin cabecera | `ImmersiveHome`: siete capítulos a pantalla completa con scroll-snap | Presentación |
| terminal | Cabecera con rutas (`./`, `>`), monoespaciada y sin radios | Secciones del servidor | Lectores técnicos |
| split | Columna fija de perfil (nombre, rol, contacto, rutas) a la izquierda (≥ lg) | Secciones del servidor | Perfil siempre visible |
| custom | `nav`: top, sidebar, index, floating · `header`: solid, capsule, institutional | `home`: sections, bento, minimal, corporate, immersive | El visitante compone la suya (ADR-011) |

`width` (contained 76 rem · wide 96 rem) aplica a todas. Personalizado no tiene CSS propio: cada pieza reutiliza la regla de la estrategia que la define con selectores `:is()`.

### Personalizador

Elegir Personalizado abre `Customizer` (`components/settings/Customizer.tsx`): un panel flotante no modal (Popover API, `popover="manual"`) montado en el layout raíz, así que sigue abierto al navegar. Agrupa estructura (`nav`, `header`, `home`, `width`), estilo (modo, paleta, tipografía, radios, densidad, sombras), movimiento y efectos (`ambient`, `accent`, `effects`).

- **Aleatorio** compone una combinación coherente (la portada de capítulos va siempre con la cápsula flotante) y nunca cambia contraste, tamaño de texto, movimiento reducido ni foco.
- **Deshacer** vuelve a la combinación anterior.
- Cada cambio se aplica dentro de una View Transition (`settings/view-transition.ts`); el panel tiene su propio `view-transition-name` para no quedar debajo de las tarjetas durante la animación.
- Con el panel cerrado, un lanzador flotante lo reabre (sobre la cápsula flotante si la navegación es `floating`).

### Fondo ambiental y detalles

`data-ambient` (`gradient`, `bubbles`, `aurora`) pinta una capa fija detrás del contenido (`components/ui/ambient-layer.tsx`, sólo CSS). `data-accent` añade titulares en degradado entre dos colores de texto AA o un halo de la paleta en las tarjetas interactivas. Ninguno cambia la estructura ni la composición; ambos se apagan con `effects=none` o en modo lectura, y las burbujas y la aurora quedan quietas con movimiento reducido.

## Cómo se evita perder estado

1. Todas las piezas del shell (`SiteHeader`, `SiteSidebar`, `ContextPanel`, `FloatingNav`) se renderizan siempre en la misma posición del árbol de `app/layout.tsx`. El CSS sobre `html[data-layout]` decide cuáles se ven.
2. `<main id="contenido">` nunca cambia de padre: React no lo desmonta al cambiar de composición, de modo que un iframe de `/lab/*` conserva su documento y su handshake.
3. `data-layout` se fija antes del primer pintado con `settingsInitSnippet()`: no hay destello de la composición por defecto.
4. Las portadas alternativas son `next/dynamic` con `ssr:false`; la editorial no descarga su código. Mientras cargan, las secciones del servidor quedan ocultas por CSS y se muestra un esqueleto del mismo tamaño.

## Contenido

Las cuatro portadas alternativas consumen `home-model.ts`, una vista derivada de `@portfolio/content` (perfil, experiencia actual, línea de tiempo, proyectos profesionales y demostrativos, laboratorios). No contienen texto profesional propio.

## Limitaciones

- Los buscadores indexan la composición editorial; las demás se renderizan en cliente.
- Las preferencias `projects` (lista/rejilla) y `experience` (línea de tiempo/compacta) sólo afectan a las secciones del servidor.
- Cada composición nueva exige comprobar 320–1920 px y la navegación por teclado por separado.
