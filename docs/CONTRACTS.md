# Contratos host ↔ microfrontend (protocolo v2)

Paquete: `@portfolio/contracts` (`packages/contracts/src`). Tests de contrato: `src/contracts.test.ts` (14 casos).

## Sobre

Todo mensaje viaja en un sobre común; cualquier otro dato que llegue por `message` se ignora.

```ts
{ v: 2, channel: "portfolio", frameId: "react" | "angular" | "vue" | "svelte", type, ...payload }
```

## Mensajes

| Dirección | `type` | Payload | Cuándo |
|-----------|--------|---------|--------|
| frame → host | `FRAME_READY` | `sections: {id,label}[]` | Al arrancar; se reenvía cada 400 ms (máx. 25) hasta recibir `HOST_READY` |
| host → frame | `HOST_READY` | `theme`, `palette?`, `custom?` | Respuesta al primer `FRAME_READY` válido |
| host → frame | `THEME` | `theme: "light" \| "dark"`, `palette?: ThemePalette` (8 predefinidas o `"custom"`), `custom?: {base, ink, accent}` (hex `#rrggbb`) | Cada cambio de modo, paleta o semilla personalizada en el host |
| host → frame | `NAVIGATE` | `section` | El usuario elige una sección en el host (o enlace profundo `#sección`) |
| frame → host | `ROUTE` | `section` | La sección activa cambió (no se reenvía si no cambia) |
| frame → host | `RESIZE` | `height` (≤ 50 000) | ResizeObserver + `requestAnimationFrame`, sólo si la altura cambia |
| frame → host | `FRAME_ERROR` | `message`, `fatal` | `error` / `unhandledrejection` globales, error handlers del framework y boundaries |
| frame → host | `INTERACTION` | `action`, `detail?` | Eventos de las demos, visibles en el bus del host |
| host → frame | `FRAME_PING` | `nonce` | Latido cada 10 s (`FRAME_HEARTBEAT_MS`) mientras está conectado |
| frame → host | `FRAME_PONG` | `nonce` | Respuesta al latido (sólo el primero se muestra en el bus) |
| frame → host | `FRAME_DISCONNECT` | `reason` | `pagehide` del frame (recarga, navegación, cierre) |
| host → frame | `PROBE` | `probe` (lista cerrada `PROBE_KINDS`), `nonce` | Sólo desde el Cockpit, a petición del visitante |
| frame → host | `PROBE_RESULT` | `probe`, `nonce`, `ok`, `detail` (≤ 300) | Respuesta a `PROBE`; `state` devuelve el tema y la apariencia aplicados de verdad |
| frame → host | `FRAME_REJECTED` | `received` (≤ 40), `reason` (≤ 200) | El frame descartó un mensaje del canal `portfolio` por versión, tipo o esquema |
| frame → host | `RECORD_PUSH` | `record` (objeto ≤ 2 kB), `baseRevision` | Propuesta de cambio del registro compartido; las reglas las aplica el host (`explainRecord`) — ADR-010 |
| host → frame | `RECORD_STATE` | `record` (válido), `revision`, `status` (`synced` · `rejected` · `conflict`), `reasons?` | Confirmación, rechazo con motivos, conflicto de revisión o difusión del cambio de otro frame |

`palette` es opcional y se valida con `isThemePalette`: un frame anterior la ignora y aplica sólo el modo; sin `palette`, el frame conserva la suya. `custom` también es opcional y se valida con `isPaletteSeed`; con `palette: "custom"` el frame deriva sus tokens con `derivePalette` (no recibe CSS, sólo tres colores validados), y al salir de `custom` elimina las propiedades inline. `FRAME_PING`/`FRAME_PONG`/`FRAME_DISCONNECT` son extensiones aditivas de v2: un frame anterior ignora `FRAME_PING` y el host sólo vigila el latido tras recibir el primer `FRAME_PONG`.

### Extensiones de diagnóstico y apariencia (aditivas, ADR-008 y ADR-009)

- `HOST_READY` y `THEME` aceptan `appearance?: FrameAppearance` (densidad, radios, sombras, movimiento, reducción de movimiento, contraste, escala de texto, foco y tipografía). Cada valor es un enumerado de `SETTINGS_SCHEMA`; `isFrameAppearance` exige exactamente esas claves. El frame lo aplica con `applySettingsToElement` sobre su `<html>`.
- Sondas disponibles (`PROBE_KINDS`): `state`, `emit-invalid-schema` (RESIZE con altura -1), `emit-bad-version` (ROUTE con `v: 1`), `emit-unknown-type` (FRAME_TAKEOVER) y `throw-error` (error no capturado, que el listener global reporta como FRAME_ERROR). Ninguna ejecuta código enviado por el host.
- `explainHostToFrameRejection(data)` devuelve el motivo legible del rechazo o `null` si el mensaje es válido o ajeno al canal; lo usan el frame (para FRAME_REJECTED) y el Contract Inspector del Cockpit.
- Un frame con una versión anterior del cliente ignora `appearance` y `PROBE`; el host no depende de ellos para funcionar.

## Validación (en ambos extremos)

1. **`origin`** exacto: el frame sólo acepta un origen de su lista autorizada (`VITE_PORTFOLIO_HOST_ORIGIN` / `PORTFOLIO_HOST_ORIGIN`, uno o varios separados por comas); el host sólo el origen del `src` de ese iframe.
   - El frame detecta el origen real del padre (`location.ancestorOrigins`, o `document.referrer` en Firefox) y lo usa como `targetOrigin` **sólo si está en la lista**. Si no lo está, no envía nada y escribe en su consola el origen rechazado y los permitidos: el host muestra el timeout con la causa probable.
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
  │◄──────────────────────── FRAME_PING  │ cada 10 s
  │ FRAME_PONG ─────────────────────────►│ sin PONG en 25 s → "disconnected"
  │ FRAME_DISCONNECT (pagehide) ────────►│ "disconnected"; un nuevo FRAME_READY reconecta solo
```

Estados del host (`FrameStatus`): `connecting` → `connected` → `disconnected` / `error`. Nunca se marca `connected` por el evento `load` del iframe: hace falta un `FRAME_READY` válido. Cada iframe tiene su propio puente: el fallo de uno no afecta a los demás.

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
