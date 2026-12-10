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

## Temas: modo × paleta (ADR-006)

El tema tiene dos ejes independientes sobre `<html>`:

| Eje | Atributo | Valores | Persistencia |
|-----|----------|---------|--------------|
| Modo | `data-theme` | `light \| dark` (preferencia `system \| light \| dark`) | `localStorage["portfolio-theme"]` |
| Paleta | `data-palette` | 8 predefinidas (`THEME_PALETTES`) o `custom` | `localStorage["portfolio-palette"]` (se borra al elegir la de defecto); la semilla personalizada en `CUSTOM_PALETTE_STORAGE_KEY` |

Paletas (60 / 30 / 10 — fondo / texto / acento):

| Paleta | 60 | 30 | 10 | Origen de los tokens |
|--------|----|----|----|----|
| Ivory & Surf (defecto) | `#EEE3CC` | `#151515` | `#00C285` | Ajustada a mano |
| Classic Forest | `#EEE2CB` | `#1B4532` | `#EE4129` | Ajustada a mano |
| Eclipse | `#2B1C33` | `#D9D3CC` | `#FF8C12` | Ajustada a mano |
| Nordic Fjord | `#E6EBEF` | `#16212C` | `#3B82F6` | Generada |
| Terracotta | `#F2E7DC` | `#2E1D16` | `#D9623B` | Generada |
| Midnight Lime | `#111316` | `#E8E8E3` | `#B5F23D` | Generada |
| Sakura Ink | `#F7EAEC` | `#2B1A20` | `#E0457B` | Generada |
| Deep Ocean | `#0E1C2B` | `#D8E4EE` | `#2EC4D6` | Generada |
| Personalizada | elegida | elegida | elegida | Derivada en el navegador |

Cascada en `tokens.css`: `:root` (ivory claro) → `[data-theme="dark"]` → `[data-palette="X"]` → `[data-palette="X"][data-theme="dark"]`. Cada bloque redefine los 39 tokens de color.

**Paletas generadas.** Las semillas viven en `PALETTE_META` (`packages/contracts/src/theme.ts`). `derivePalette(seed, mode)` (`contracts/src/palette.ts`) calcula los 44 tokens (39 de color y sombra más las 5 tintas de marca), forzando por construcción los mínimos AA: texto ≥ 7 y muted, subtle y primary-ink ≥ 4,5 sobre fondo, superficies y primary-soft, y foreground del acento ≥ 4,5. `pnpm --filter @portfolio/design-tokens palettes` reescribe el bloque `@generated` de `tokens.css`; un test falla si queda desfasado.

**Paleta personalizada.** El usuario elige fondo, texto y acento con tres `<input type="color">` (o una aleatoria). Se aplica la misma `derivePalette` en tiempo de ejecución como propiedades inline sobre `<html>`, tanto en el host (también en el script sin destello, que guarda los mapas claro y oscuro) como en cada frame, que recibe la semilla en `custom` y deriva sus propios tokens. Un test de propiedades comprueba AA sobre 300 semillas aleatorias.

- **Acento vs. tinta:** `--color-primary` es el relleno del acento (botones, puntos, marcas). Para texto, enlaces, foco y trazos de diagramas se usa `--color-primary-ink`, la variante que cumple 4,5:1 sobre todas las superficies. Sobre superficies invertidas, `--color-accent-inverse`.
- **Selector:** `ThemeSwitcher` (cabecera, visible en todas las pantallas) abre un popover nativo (Popover API) con los tres modos, las ocho paletas y la personalizada, todo como radios accesibles.
- **Sin destello:** el script inline del layout aplica modo y paleta antes del primer pintado.
- **Aplicación:** `applyPortfolioTheme(mode, palette?)` (contracts) establece `data-theme`, `data-palette`, la clase `dark` y `color-scheme`. Angular además fija `data-bs-theme`.
- **Propagación:** el host envía modo y paleta en `HOST_READY` y en cada `THEME`. En standalone, los frames siguen la preferencia del sistema con la paleta por defecto.
- **Transición:** View Transitions cuando el navegador las soporta: el tema nuevo se revela en círculo desde el botón del selector (`data-theme-origin`, `--vt-x/--vt-y`). Si no, `data-theme-transition` anima sólo colores durante 260 ms. Con reduced motion el cambio es inmediato.

## Contraste (WCAG 2.2 AA)

`packages/design-tokens/test/contrast.test.mjs` (`pnpm test`) resuelve la cascada de `tokens.css` para las seis combinaciones paleta × modo y comprueba: texto, muted, subtle y primary-ink sobre todas las superficies (≥ 4,5), estados y niveles de evidencia, foregrounds de rellenos, anillo de foco (≥ 3), `accent-inverse` sobre la superficie invertida, que cada bloque oscuro redefine todas las claves del claro, que los canales `-rgb` coinciden y que las muestras de `PALETTE_META` existen en los tokens. Además, axe-core audita el host y los frames en las seis combinaciones (ver `docs/TESTING.md`).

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
