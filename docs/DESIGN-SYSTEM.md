# Sistema de diseño

Fuente única: `packages/design-tokens/src/tokens.css`. Ninguna app define colores, espaciados ni duraciones propias; sólo redefine su **marca** (`--color-brand`, `--color-brand-ink`).

## Archivos

| Archivo | Uso | Consumidores |
|---------|-----|--------------|
| `tokens.css` | Variables `:root` + `[data-theme="dark"]`: color semántico, evidencia, marcas por framework, tipografía, espaciado, radios, sombras, breakpoints, z-index, estados, movimiento | Todas |
| `tailwind-theme.css` | `@theme inline`: expone los tokens como utilidades (`bg-surface-2`, `text-muted-foreground`, `ease-standard`…) | core, React, Vue, Svelte |
| `bootstrap-bridge.css` | Variables `--bs-*` (incl. canales RGB) y overrides de `.btn-primary`, `.btn-outline-secondary`, `.card`, `.form-control`, `.table` | Angular |
| `frame-base.css` | Base común de los frames: `.grid` sin desbordamiento, `.pf-skeleton`, `.pf-enter`, `.pf-eyebrow`, `.pf-code`, `.pf-sr-only`, reduced motion | Microfrontends |
| `app.css` | Entrada para apps Vite con Tailwind: tokens + Tailwind + tema + base | React, Vue, Svelte |

### Orden de importación en Angular

```scss
@import "@portfolio/design-tokens/tokens.css";
@import "bootstrap/scss/…";                       // sólo módulos usados
@import "@portfolio/design-tokens/src/bootstrap-bridge"; // SIN extensión: Sass lo inlinea aquí
@import "@portfolio/design-tokens/src/frame-base";
```

Con extensión `.css`, Sass emite un `@import` de CSS que el bundler eleva al principio y Bootstrap prevalece en la cascada (detectado por axe: contraste 4,14:1 en `btn-outline-secondary` en tema oscuro).

## Temas

- **Preferencia:** `system | light | dark`, persistida en `localStorage` (`portfolio-theme`). El core la resuelve con `matchMedia` y la aplica antes del primer pintado mediante un script inline (sin destello).
- **Aplicación:** `applyPortfolioTheme()` (contracts) establece `data-theme`, la clase `dark` y `color-scheme`. Angular además fija `data-bs-theme`.
- **Propagación:** el host envía `THEME` a cada frame en el handshake y en cada cambio. En standalone, los frames siguen la preferencia del sistema.
- **Transición:** el core añade `data-theme-transition` durante el cambio para animar sólo colores; desactivado con reduced motion.

## Contraste (WCAG 2.2 AA)

Auditado con axe-core en ambos temas para el host y los cuatro frames (ver `docs/TESTING.md`). `--color-text-subtle` claro es `#646a78`: ≥ 4,5:1 sobre todas las superficies claras (`#ffffff` 5,42 · `#f6f6f3` 5,01 · `#efeee9` 4,67).

## Movimiento

Tokens `--motion-fast|base|slow`, `--motion-ease`, `--motion-ease-out`, `--motion-distance`. Con `prefers-reduced-motion: reduce` las duraciones y distancias pasan a 0. Las transiciones JS (Svelte) leen `prefersReducedMotion` y multiplican su duración por 0. Sólo se animan `opacity` y `transform`.

## Equivalencias entre frameworks

| Concepto | core (Next) | React | Vue | Svelte | Angular |
|----------|-------------|-------|-----|--------|---------|
| Botón | `components/ui/button.tsx` | `components/ui/Button.tsx` | `components/ui/PButton.vue` | `lib/ui/Button.svelte` | `.btn .btn-primary` / `.btn-outline-secondary` |
| Tarjeta | `components/ui/card.tsx` | `components/ui/Card.tsx` | `components/ui/PCard.vue` | `lib/ui/Card.svelte` | `.card` |
| Pestañas | — | `components/tabs/Tabs.tsx` (compound) | `components/ui/PTabs.vue` (slots) | `lib/ui/Tabs.svelte` (snippet) | `.nav-pills` |
| Caso técnico | — | `CaseStudy.tsx` | `CaseStudy.vue` | `CaseStudy.svelte` | `shared/ui/case-study.component.ts` |

Las variantes de botón (`primary`, `outline`, `danger`), radios (`rounded-full`), alturas táctiles (≥ 40 px) y estados (`hover`, `active:scale`, `disabled`, `focus-visible` global) son idénticos en todos.
