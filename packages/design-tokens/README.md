# @portfolio/design-tokens

Tokens CSS compartidos por las cinco apps del monorepo y sus puentes hacia Tailwind v4 y Bootstrap 5.3.

| Export | Uso |
|--------|-----|
| `./tokens.css` | Variables de diseño: modo (`[data-theme="dark"]`) × paleta (`[data-palette="ivory\|forest\|eclipse"]`). Contraste verificado con `pnpm test` (`test/contrast.test.mjs`) |
| `./tailwind-theme.css` | `@theme inline` para Tailwind v4 |
| `./bootstrap-bridge.css` | Variables `--bs-*` y overrides de componentes Bootstrap (sólo Angular) |
| `./frame-base.css` | Base común de los microfrontends |
| `./app.css` | Entrada Tailwind para apps Vite (añade `@source` locales en cada app) |

Para cambiar la identidad visual edita `src/tokens.css` y ejecuta `pnpm build` y `pnpm e2e` (incluye auditoría de contraste).

Documentación completa: [docs/DESIGN-SYSTEM.md](../../docs/DESIGN-SYSTEM.md).
