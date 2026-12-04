# Contratos host ↔ microfrontend (protocolo v2)

Paquete: `@portfolio/contracts` (`packages/contracts/src`). Tests de contrato: `src/contracts.test.ts` (9 casos).

## Sobre

Todo mensaje viaja en un sobre común; cualquier otro dato que llegue por `message` se ignora.

```ts
{ v: 2, channel: "portfolio", frameId: "react" | "angular" | "vue" | "svelte", type, ...payload }
```

## Mensajes

| Dirección | `type` | Payload | Cuándo |
|-----------|--------|---------|--------|
| frame → host | `FRAME_READY` | `sections: {id,label}[]` | Al arrancar; se reenvía cada 400 ms (máx. 25) hasta recibir `HOST_READY` |
| host → frame | `HOST_READY` | `theme` | Respuesta al primer `FRAME_READY` válido |
| host → frame | `THEME` | `theme: "light" \| "dark"` | Cada cambio de tema en el host |
| host → frame | `NAVIGATE` | `section` | El usuario elige una sección en el host (o enlace profundo `#sección`) |
| frame → host | `ROUTE` | `section` | La sección activa cambió (no se reenvía si no cambia) |
| frame → host | `RESIZE` | `height` (≤ 50 000) | ResizeObserver + `requestAnimationFrame`, sólo si la altura cambia |
| frame → host | `FRAME_ERROR` | `message`, `fatal` | `error` / `unhandledrejection` globales, error handlers del framework y boundaries |
| frame → host | `INTERACTION` | `action`, `detail?` | Eventos de las demos, visibles en el bus del host |

## Validación (en ambos extremos)

1. **`origin`** exacto: el frame sólo acepta el origen del host (`VITE_PORTFOLIO_HOST_ORIGIN` / `PORTFOLIO_HOST_ORIGIN`); el host sólo el origen del `src` de ese iframe.
2. **`source`**: el frame exige `event.source === window.parent`; el host exige `event.source === iframe.contentWindow`. Un iframe no puede hacerse pasar por otro.
3. **Esquema**: guardas `isHostToFrameMessage` / `isFrameToHostMessage` comprueban versión, canal, `frameId`, tipo y cada campo (ids de sección `^[a-z0-9-]{1,40}$`, longitudes de texto acotadas, altura finita y acotada).
4. **`targetOrigin`** explícito en cada `postMessage` (nunca `"*"`).

## Ciclo de vida

```
frame                                   host (useFrameBridge)
  │ FRAME_READY ×n (cada 400 ms) ───────►│ valida → estado "ready", guarda secciones
  │◄──────────────────────── HOST_READY  │ (con tema actual)
  │ ROUTE(sección inicial) ─────────────►│ marca sección activa, actualiza #hash
  │ RESIZE(altura) ─────────────────────►│ ajusta alto del iframe
  │◄──────────────────────────── THEME   │ (cada cambio de tema)
  │◄───────────────────────── NAVIGATE   │ (clic en el selector del host)
  │ ROUTE ──────────────────────────────►│
  │ FRAME_ERROR / INTERACTION ──────────►│ bus de eventos; FRAME_ERROR fatal → estado de error
```

- **Timeout:** si no hay `FRAME_READY` válido en 12 s (`FRAME_HANDSHAKE_TIMEOUT_MS`), el host muestra estado de error con **Reintentar** (recarga el iframe con un nuevo `key`).
- **Navegación pendiente:** un `NAVIGATE` solicitado antes de estar conectado se guarda y se envía tras el handshake.
- **Limpieza:** `disconnect()` elimina listeners, `ResizeObserver` y timers; cada adaptador lo invoca al desmontar (React effect, `app.onUnmount` en Vue, `onDestroy` en Svelte, `DestroyRef` en Angular).

## API del cliente

```ts
const host = connectToHost({
  frameId: "vue",
  sections: [{ id: "overview", label: "Visión general" }, …],
  hostOrigin: import.meta.env.VITE_PORTFOLIO_HOST_ORIGIN,
  onNavigate: (section) => …,
  onConnectionChange: (connected) => …,
});
host.embedded;                 // false en standalone: no se conecta y aplica el tema del sistema
host.reportRoute("cases");
host.reportInteraction("schema-form-submit", "integration");
host.reportError(err, /* fatal */ false);
host.disconnect();
```

El host usa `readFrameMessage(event, { origin, source, frameId })` y `postToFrame(target, payload, origin)`.

## Adaptadores por framework

| App | Adaptador | Patrón |
|-----|-----------|--------|
| React | `src/host/HostProvider.tsx` + `context.ts` | Context Provider; conexión en `ref`, `connected` por callback |
| Vue | `src/host/host.ts` | Plugin `app.use()` + `provide/inject`; `watch` de la sección emite `ROUTE`; `app.config.errorHandler` → `FRAME_ERROR` |
| Svelte | `src/lib/host.svelte.ts` | Clase con campos `$state`; el setter de la sección emite `ROUTE`; `createContext` |
| Angular | `src/app/core/host-bridge.service.ts` | Servicio inyectable con signals, `provideAppInitializer`, `ErrorHandler` propio |

## Versionado

`PORTFOLIO_MESSAGE_VERSION = 2`. Un cambio incompatible incrementa la versión; host y frames rechazan versiones distintas, de modo que un despliegue desfasado falla de forma visible (timeout + reintento) en lugar de comportarse de forma impredecible.
