# Seguridad

Superficie real del sitio: contenido estático, cuatro documentos de terceros-propios incrustados y un canal de mensajería entre orígenes. No hay backend propio, autenticación ni datos de usuarios.

## Aislamiento de iframes

- `sandbox="allow-scripts allow-same-origin allow-forms"`: sin `allow-top-navigation`, `allow-popups` ni `allow-modals`; un frame no puede navegar el host.
- `allow-same-origin` es necesario para que cada frame use su propio `localStorage` (borrador del formulario Vue) y sus módulos ES; es seguro porque cada frame vive en un **origen distinto** del host (con el mismo origen, la combinación con `allow-scripts` anularía el sandbox).
- Cada microfrontend envía `Content-Security-Policy: frame-ancestors 'self' <host>`: sólo el host puede incrustarlo.

## Mensajería

Validación de `origin`, `source` y esquema en ambos extremos, `targetOrigin` explícito y textos acotados (ver [CONTRACTS.md](CONTRACTS.md)). Los textos recibidos se renderizan como texto (React escapa), nunca como HTML.

## Cabeceras del core (`apps/core/next.config.ts`)

| Cabecera | Valor |
|----------|-------|
| `Content-Security-Policy` | `default-src 'self'` · `frame-src 'self' <orígenes de los 4 frames>` · `frame-ancestors 'none'` · `object-src 'none'` · `base-uri 'self'` · `form-action 'self'` · `img-src 'self' data: blob:` · `style-src 'self' 'unsafe-inline'` · `script-src 'self' 'unsafe-inline'` (+ `'unsafe-eval'` sólo en desarrollo) · `connect-src 'self'` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |
| `X-Powered-By` | eliminado |

**Riesgo aceptado:** `script-src 'unsafe-inline'`. Lo requieren el script de tema previo al pintado y los scripts inline de hidratación de Next. Las páginas son estáticas (prerenderizadas con Cache Components), por lo que un nonce por petición obligaría a renderizarlas dinámicamente. Mitigación: no hay entrada de usuario que llegue al HTML del host; el JSON-LD escapa `<`. Endurecimiento posible: hashes `sha256-` del script de tema generados en build.

## Dependencias y secretos

- Sin secretos: todas las variables son públicas (`NEXT_PUBLIC_*`, `VITE_*`, `define`). `.env*.local` está en `.gitignore`.
- `pnpm-lock.yaml` único en la raíz; `allowBuilds` limita los scripts de instalación permitidos.
- **Next.js 16.4.0 tiene un aviso de vulnerabilidad conocida** (el propio `next build` lo indica). Actualizar con `next upgrade --agent=security` desde `apps/core` antes de desplegar. En CI: `pnpm audit --prod` como paso informativo.

## Formularios

Las demos validan en cliente (esquema Vue, Reactive Forms en Angular) y lo declaran: no envían datos a ningún servidor. Cualquier formulario real requeriría validación en servidor.

## Privacidad

El teléfono del propietario se publica por su decisión. Los datos de contacto de terceros (referencias laborales) no aparecen ni en las páginas ni en el PDF descargable, que se publica redactado (ver [CONTENT.md](CONTENT.md)). Las páginas de los microfrontends llevan `noindex`; el SEO se concentra en el core.
