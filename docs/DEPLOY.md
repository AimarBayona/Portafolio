# Despliegue y CI/CD

## Topología de producción

Cinco despliegues independientes, un dominio. Cada frame en su propio **origen** (requisito de seguridad del sandbox, ver [SECURITY.md](SECURITY.md)):

| App | Destino sugerido | Artefacto | Origen ejemplo |
|-----|------------------|-----------|----------------|
| core | Plataforma con runtime Node (Vercel, Netlify, contenedor `next start`) — `/lab/[framework]` usa Partial Prerender | `apps/core/.next` | `https://<dominio>` |
| React | Hosting estático / CDN | `apps/React/dist` | `https://react.<dominio>` |
| Vue | Hosting estático / CDN | `apps/vue/dist` | `https://vue.<dominio>` |
| Svelte | Hosting estático / CDN | `apps/svelte/dist` | `https://svelte.<dominio>` |
| Angular | Estático (`dist/angular/browser`, rutas prerenderizadas + fallback `index.csr.html`) o SSR Node (`dist/angular/server/server.mjs`) | `apps/Angular/dist/angular` | `https://angular.<dominio>` |

## Configuración por entorno

Todas las variables se resuelven **en build** (no hay secretos). Tras cambiar una variable en Vercel hay que **redesplegar** ese proyecto: no basta con guardarla.

```bash
# core (proyecto Vercel de apps/core)
NEXT_PUBLIC_SITE_URL=https://<core>
NEXT_PUBLIC_FRAME_URL_REACT=https://<react>
NEXT_PUBLIC_FRAME_URL_VUE=https://<vue>
NEXT_PUBLIC_FRAME_URL_SVELTE=https://<svelte>
NEXT_PUBLIC_FRAME_URL_ANGULAR=https://<angular>

# React, Vue, Svelte (un valor por proyecto; varios orígenes separados por comas)
VITE_PORTFOLIO_HOST_ORIGIN=https://<core>[,https://<dominio-propio>]

# Angular (lo lee scripts/build.mjs y lo inyecta como `define`)
PORTFOLIO_HOST_ORIGIN=https://<core>[,https://<dominio-propio>]
```

`VITE_PORTFOLIO_HOST_ORIGIN` debe contener el origen **exacto** desde el que se abre el portafolio (esquema + host, sin ruta). Si el core se sirve en varios dominios (p. ej. `*.vercel.app` y un dominio propio) hay que listarlos todos. Las URL de *preview* de Vercel cambian en cada despliegue: no se autorizan de forma genérica (no se usa `*`).

### Proyectos de Vercel

| Proyecto | Root Directory | Framework | Build Command | Output Directory |
|----------|----------------|-----------|---------------|------------------|
| core | `apps/core` | Next.js | por defecto | por defecto |
| React | `apps/React` | Vite | por defecto (`pnpm run build`) | `dist` |
| Vue | `apps/vue` | Vite | por defecto | `dist` |
| Svelte | `apps/svelte` | Vite | por defecto | `dist` |
| Angular | `apps/Angular` | Angular / Other | lo fija `apps/Angular/vercel.json` (`pnpm run build`) | lo fija `vercel.json` (`dist/angular/browser`) |

Angular se sirve como estático: rutas prerenderizadas (`/overview`, `/cases`, `/architecture`) y `index.csr.html` como *fallback* (rewrite en `vercel.json`). Publicar `dist/angular` en lugar de `dist/angular/browser` produce 404 en `/` y expone el bundle de servidor.

### Cabeceras de los frames en producción

`vite.config.ts` y `angular.json` sólo aplican `frame-ancestors` en `dev`/`preview`. En Vercel hay que declararla con el dominio del core en el `vercel.json` de cada frame (no admite variables de entorno):

```json
{
  "headers": [{
    "source": "/(.*)",
    "headers": [
      { "key": "Content-Security-Policy", "value": "frame-ancestors 'self' https://<core>" },
      { "key": "X-Content-Type-Options", "value": "nosniff" }
    ]
  }]
}
```

Sin esta cabecera cualquier sitio podría incrustar los laboratorios (aunque no podría hablar con ellos: el frame sólo responde a su lista de orígenes).

## Orden de despliegue

1. Frames (son compatibles hacia atrás mientras `PORTFOLIO_MESSAGE_VERSION` no cambie).
2. Core.

Si cambia la versión del protocolo, desplegar host y frames en la misma ventana: un desfase produce un fallo visible (no silencioso).

## CI/CD

Pipeline definido en `.github/workflows/ci.yml` (el repositorio es público en GitHub, pero aún no registra ejecuciones del pipeline):

| Job | Pasos | Bloquea merge |
|-----|-------|---------------|
| `quality` | `pnpm install --frozen-lockfile` → `pnpm lint` → `pnpm test` → `pnpm build` (Turborepo con caché) | Sí |
| `e2e` | Levanta `pnpm dev`, espera los cinco puertos, `pnpm e2e` (integración, overflow, escenarios, axe) con Chrome del runner | Sí |
| `vitals` | `next start` del core + `pnpm e2e:vitals` | No (informativo hasta corregir el TBT de `/`, ver TESTING.md) |

CD recomendado: un proyecto por app en la plataforma de hosting con *root directory* en `apps/<app>` y filtro `turbo-ignore` para redeplegar sólo lo que cambió.

## Lista de comprobación previa a producción

- [ ] Actualizar Next.js por el aviso de seguridad (`next upgrade --agent=security` en `apps/core`).
- [ ] Definir dominio y `NEXT_PUBLIC_SITE_URL` (campo pendiente `site.url`).
- [ ] Completar LinkedIn en `packages/content/src/profile.ts` (GitHub ya enlaza el repositorio del portafolio).
- [ ] Cabeceras `frame-ancestors` en los cuatro hostings estáticos.
- [ ] `pnpm build && pnpm e2e` contra los orígenes de staging.
