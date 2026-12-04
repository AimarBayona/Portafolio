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

Todas las variables se resuelven **en build** (no hay secretos):

```bash
# core
NEXT_PUBLIC_SITE_URL=https://<dominio>
NEXT_PUBLIC_FRAME_URL_REACT=https://react.<dominio>
NEXT_PUBLIC_FRAME_URL_VUE=https://vue.<dominio>
NEXT_PUBLIC_FRAME_URL_SVELTE=https://svelte.<dominio>
NEXT_PUBLIC_FRAME_URL_ANGULAR=https://angular.<dominio>

# React, Vue, Svelte
VITE_PORTFOLIO_HOST_ORIGIN=https://<dominio>

# Angular (constante de compilación; el valor por defecto de angular.json es localhost)
pnpm --filter @portfolio/angular exec ng build --define "PORTFOLIO_HOST_ORIGIN='https://<dominio>'"
```

### Cabeceras de los frames en producción

`vite.config.ts` y `angular.json` sólo aplican `frame-ancestors` en `dev`/`preview`. En el hosting estático hay que declararla. Ejemplo (Netlify `_headers` / equivalente en Vercel `headers`, Cloudflare, Nginx):

```
/*
  Content-Security-Policy: frame-ancestors 'self' https://<dominio>
  X-Content-Type-Options: nosniff
```

Sin esta cabecera cualquier sitio podría incrustar los laboratorios; con un origen distinto del configurado, el host no completa el handshake (timeout + Reintentar), lo que hace visible un error de configuración.

## Orden de despliegue

1. Frames (son compatibles hacia atrás mientras `PORTFOLIO_MESSAGE_VERSION` no cambie).
2. Core.

Si cambia la versión del protocolo, desplegar host y frames en la misma ventana: un desfase produce un fallo visible (no silencioso).

## CI/CD

Pipeline definido en `.github/workflows/ci.yml` (pendiente de ejecutar en GitHub: el repositorio aún no tiene remoto propio):

| Job | Pasos | Bloquea merge |
|-----|-------|---------------|
| `quality` | `pnpm install --frozen-lockfile` → `pnpm lint` → `pnpm test` → `pnpm build` (Turborepo con caché) | Sí |
| `e2e` | Levanta `pnpm dev`, espera los cinco puertos, `pnpm e2e` (integración, overflow, escenarios, axe) con Chrome del runner | Sí |
| `vitals` | `next start` del core + `pnpm e2e:vitals` | No (informativo hasta corregir el TBT de `/`, ver TESTING.md) |

CD recomendado: un proyecto por app en la plataforma de hosting con *root directory* en `apps/<app>` y filtro `turbo-ignore` para redeplegar sólo lo que cambió.

## Lista de comprobación previa a producción

- [ ] Actualizar Next.js por el aviso de seguridad (`next upgrade --agent=security` en `apps/core`).
- [ ] Definir dominio y `NEXT_PUBLIC_SITE_URL` (campo pendiente `site.url`).
- [ ] Completar LinkedIn y GitHub en `packages/content/src/profile.ts`.
- [ ] Cabeceras `frame-ancestors` en los cuatro hostings estáticos.
- [ ] `pnpm build && pnpm e2e` contra los orígenes de staging.
