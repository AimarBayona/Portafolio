import { afterEach, describe, expect, it, vi } from "vitest";
import {
  connectToHost,
  createMessage,
  isFrameToHostMessage,
  isHostToFrameMessage,
  readFrameMessage,
  PORTFOLIO_MESSAGE_VERSION,
  parseOriginList,
  resolveHostOrigin,
  contrast,
  derivePalette,
  PALETTE_TOKEN_KEYS,
  type PaletteSeed,
  pickFrameAppearance,
  DEFAULT_SETTINGS,
  explainHostToFrameRejection,
  coerceSettings,
  validateSettings,
  encodeSettings,
  decodeSettings,
  settingsInitSnippet,
  SETTINGS_STORAGE_KEY,
  INITIAL_RECORD,
  decideRecordPush,
  explainRecord,
  diffSettings,
} from "./index";

const HOST = "http://localhost:3000";

describe("esquemas de mensajes", () => {
  it("acepta mensajes host → frame válidos", () => {
    expect(isHostToFrameMessage(createMessage({ type: "HOST_READY", frameId: "react", theme: "dark" }))).toBe(true);
    expect(isHostToFrameMessage(createMessage({ type: "THEME", theme: "light" }))).toBe(true);
    expect(isHostToFrameMessage(createMessage({ type: "NAVIGATE", section: "cases" }))).toBe(true);
  });

  it("paleta: opcional (compatibilidad v2) y validada cuando está presente", () => {
    expect(isHostToFrameMessage(createMessage({ type: "THEME", theme: "dark", palette: "eclipse" }))).toBe(true);
    expect(isHostToFrameMessage(createMessage({ type: "HOST_READY", frameId: "vue", theme: "light", palette: "forest" }))).toBe(true);
    expect(isHostToFrameMessage(createMessage({ type: "THEME", theme: "dark", palette: "neon" as never }))).toBe(false);
    expect(isHostToFrameMessage(createMessage({ type: "HOST_READY", frameId: "vue", theme: "light", palette: 1 as never }))).toBe(false);
  });

  it("semilla personalizada: opcional y con tres colores #rrggbb exactos", () => {
    const custom = { base: "#f3efe7", ink: "#1d1b2e", accent: "#6c5ce7" };
    expect(isHostToFrameMessage(createMessage({ type: "THEME", theme: "dark", palette: "custom", custom }))).toBe(true);
    expect(isHostToFrameMessage(createMessage({ type: "HOST_READY", frameId: "react", theme: "light", palette: "custom", custom }))).toBe(true);
    for (const bad of [{ ...custom, accent: "red" }, { ...custom, base: "#fff" }, { base: custom.base, ink: custom.ink }, "x"]) {
      expect(isHostToFrameMessage(createMessage({ type: "THEME", theme: "dark", palette: "custom", custom: bad as never }))).toBe(false);
    }
  });

  it("rechaza versión, canal, tipos y payloads inválidos", () => {
    expect(isHostToFrameMessage({ v: 1, channel: "portfolio", type: "THEME", theme: "dark" })).toBe(false);
    expect(isHostToFrameMessage({ v: PORTFOLIO_MESSAGE_VERSION, channel: "other", type: "THEME", theme: "dark" })).toBe(false);
    expect(isHostToFrameMessage(createMessage({ type: "THEME", theme: "blue" as never }))).toBe(false);
    expect(isHostToFrameMessage(createMessage({ type: "NAVIGATE", section: "../admin" }))).toBe(false);
    expect(isHostToFrameMessage(null)).toBe(false);
    expect(isHostToFrameMessage("THEME")).toBe(false);
  });

  it("valida payloads frame → host", () => {
    expect(isFrameToHostMessage(createMessage({ type: "FRAME_READY", frameId: "vue", sections: [{ id: "overview", label: "Visión" }] }))).toBe(true);
    expect(isFrameToHostMessage(createMessage({ type: "RESIZE", frameId: "vue", height: 900 }))).toBe(true);
    expect(isFrameToHostMessage(createMessage({ type: "RESIZE", frameId: "vue", height: Number.NaN }))).toBe(false);
    expect(isFrameToHostMessage(createMessage({ type: "RESIZE", frameId: "vue", height: 1e9 }))).toBe(false);
    expect(isFrameToHostMessage(createMessage({ type: "ROUTE", frameId: "nextjs" as never, section: "x" }))).toBe(false);
    expect(isFrameToHostMessage(createMessage({ type: "FRAME_ERROR", frameId: "svelte", message: "", fatal: false }))).toBe(false);
    expect(isFrameToHostMessage(createMessage({ type: "INTERACTION", frameId: "svelte", action: "sort" }))).toBe(true);
  });
});

describe("navegación profunda (extensión aditiva)", () => {
  const route = (extra: Record<string, unknown>) => ({ v: PORTFOLIO_MESSAGE_VERSION, channel: "portfolio", type: "ROUTE", frameId: "react", section: "state", ...extra });

  it("acepta ROUTE y NAVIGATE sin los campos nuevos (compatibilidad con frames y hosts previos)", () => {
    expect(isFrameToHostMessage(route({}))).toBe(true);
    expect(isHostToFrameMessage(createMessage({ type: "NAVIGATE", section: "state" }))).toBe(true);
    expect(isFrameToHostMessage(createMessage({ type: "FRAME_READY", frameId: "vue", sections: [] }))).toBe(true);
  });

  it("valida path coherente con la sección y migas acotadas", () => {
    expect(isFrameToHostMessage(route({ path: "state/zustand", trail: [{ path: "state", label: "Estado" }] }))).toBe(true);
    expect(isFrameToHostMessage(route({ path: "forms/signup" }))).toBe(false); // otra sección
    expect(isFrameToHostMessage(route({ path: "state/../x" }))).toBe(false);
    expect(isFrameToHostMessage(route({ path: "state/a/b/c/d" }))).toBe(false); // más de 4 niveles
    expect(isFrameToHostMessage(route({ trail: [] }))).toBe(false);
    expect(isFrameToHostMessage(route({ trail: Array.from({ length: 6 }, () => ({ path: "state", label: "x" })) }))).toBe(false);
    expect(isFrameToHostMessage(route({ trail: [{ path: "state", label: "<".repeat(61) }] }))).toBe(false);
    expect(isHostToFrameMessage(createMessage({ type: "NAVIGATE", section: "state", path: "forms" }))).toBe(false);
    expect(isFrameToHostMessage(createMessage({ type: "FRAME_READY", frameId: "vue", sections: [], nav: "frame" }))).toBe(true);
    expect(isFrameToHostMessage({ ...createMessage({ type: "FRAME_READY", frameId: "vue", sections: [] }), nav: "host" })).toBe(false);
  });
});

describe("readFrameMessage (lado host)", () => {
  const source = {} as Window;
  const expected = { origin: "http://localhost:3001", source, frameId: "react" as const };
  const data = createMessage({ type: "RESIZE", frameId: "react", height: 10 });

  it("acepta origin + source + frameId correctos", () => {
    expect(readFrameMessage({ origin: expected.origin, source, data }, expected)).toEqual(data);
  });

  it("rechaza origin, source o frameId ajenos", () => {
    expect(readFrameMessage({ origin: "http://evil.test", source, data }, expected)).toBeNull();
    expect(readFrameMessage({ origin: expected.origin, source: {} as Window, data }, expected)).toBeNull();
    expect(readFrameMessage({ origin: expected.origin, source, data: { ...data, frameId: "vue" } }, expected)).toBeNull();
  });

  it("acepta FRAME_DISCONNECT con source nulo (documento ya descargado) y nada más", () => {
    const bye = createMessage({ type: "FRAME_DISCONNECT", frameId: "react", reason: "pagehide" });
    expect(readFrameMessage({ origin: expected.origin, source: null, data: bye }, expected)).toEqual(bye);
    expect(readFrameMessage({ origin: "http://evil.test", source: null, data: bye }, expected)).toBeNull();
    expect(readFrameMessage({ origin: expected.origin, source: null, data }, expected)).toBeNull();
  });
});

/** Ventana simulada: un iframe cuyo `parent` es otra ventana. */
function createFrameWindow() {
  const parent = { postMessage: vi.fn() };
  const target = new EventTarget();
  const win = Object.assign(target, {
    parent,
    document,
    requestAnimationFrame: (cb: FrameRequestCallback) => setTimeout(() => cb(0), 0) as unknown as number,
    cancelAnimationFrame: (id: number) => clearTimeout(id),
    ResizeObserver: undefined,
    matchMedia: undefined,
  }) as unknown as Window;
  const emit = (data: unknown, origin = HOST, source: unknown = parent) =>
    target.dispatchEvent(Object.assign(new Event("message"), { data, origin, source }));
  return { win, parent, emit };
}

describe("connectToHost (lado frame)", () => {
  afterEach(() => vi.useRealTimers());

  it("reintenta FRAME_READY hasta el handshake y luego se detiene", () => {
    vi.useFakeTimers();
    const { win, parent, emit } = createFrameWindow();
    const conn = connectToHost({ frameId: "react", sections: [], win, hostOrigin: HOST, retryMs: 100 });
    vi.advanceTimersByTime(250);
    const readyCalls = () => parent.postMessage.mock.calls.filter(([m]) => m.type === "FRAME_READY").length;
    expect(readyCalls()).toBe(3);

    emit(createMessage({ type: "HOST_READY", frameId: "react", theme: "dark" }));
    expect(conn.isConnected()).toBe(true);
    expect(document.documentElement.dataset["theme"]).toBe("dark");
    vi.advanceTimersByTime(1000);
    expect(readyCalls()).toBe(3);
    conn.disconnect();
  });

  it("aplica modo y paleta del host; un THEME sin paleta conserva la actual", () => {
    const { win, emit } = createFrameWindow();
    const onTheme = vi.fn();
    const conn = connectToHost({ frameId: "angular", sections: [], win, hostOrigin: HOST, onTheme });
    emit(createMessage({ type: "HOST_READY", frameId: "angular", theme: "dark", palette: "forest" }));
    expect(document.documentElement.dataset["palette"]).toBe("forest");
    expect(onTheme).toHaveBeenLastCalledWith("dark", "forest", undefined, undefined);
    emit(createMessage({ type: "THEME", theme: "light" }));
    expect(document.documentElement.dataset["theme"]).toBe("light");
    expect(document.documentElement.dataset["palette"]).toBe("forest");
    emit(createMessage({ type: "THEME", theme: "light", palette: "eclipse" }));
    expect(document.documentElement.dataset["palette"]).toBe("eclipse");
    conn.disconnect();
  });

  it("paleta personalizada: aplica los tokens derivados en línea, re-deriva al cambiar de modo y los retira al salir", () => {
    const { win, emit } = createFrameWindow();
    const conn = connectToHost({ frameId: "vue", sections: [], win, hostOrigin: HOST });
    const root = document.documentElement;
    const custom = { base: "#f3efe7", ink: "#1d1b2e", accent: "#6c5ce7" };
    emit(createMessage({ type: "HOST_READY", frameId: "vue", theme: "light", palette: "custom", custom }));
    expect(root.dataset["palette"]).toBe("custom");
    expect(root.style.getPropertyValue("--color-background")).toBe(derivePalette(custom, "light")["--color-background"]);
    emit(createMessage({ type: "THEME", theme: "dark" }));
    expect(root.style.getPropertyValue("--color-background")).toBe(derivePalette(custom, "dark")["--color-background"]);
    emit(createMessage({ type: "THEME", theme: "dark", palette: "ivory" }));
    expect(PALETTE_TOKEN_KEYS.every((k) => root.style.getPropertyValue(k) === "")).toBe(true);
    conn.disconnect();
  });

  it("ignora mensajes con origin o source no autorizados", () => {
    const { win, parent, emit } = createFrameWindow();
    const onNavigate = vi.fn();
    const conn = connectToHost({ frameId: "vue", sections: [], win, hostOrigin: HOST, onNavigate });
    emit(createMessage({ type: "NAVIGATE", section: "cases" }), "http://evil.test");
    emit(createMessage({ type: "NAVIGATE", section: "cases" }), HOST, {});
    expect(onNavigate).not.toHaveBeenCalled();
    emit(createMessage({ type: "NAVIGATE", section: "cases" }));
    expect(onNavigate).toHaveBeenCalledWith("cases");
    expect(parent.postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: "FRAME_READY" }), HOST);
    conn.disconnect();
  });

  it("no duplica rutas y libera listeners al desconectar", () => {
    const { win, parent, emit } = createFrameWindow();
    const onNavigate = vi.fn();
    const conn = connectToHost({ frameId: "svelte", sections: [], win, hostOrigin: HOST, onNavigate });
    emit(createMessage({ type: "HOST_READY", frameId: "svelte", theme: "light" }));
    conn.reportRoute("cases");
    conn.reportRoute("cases");
    expect(parent.postMessage.mock.calls.filter(([m]) => m.type === "ROUTE")).toHaveLength(1);

    conn.disconnect();
    emit(createMessage({ type: "NAVIGATE", section: "overview" }));
    expect(onNavigate).not.toHaveBeenCalled();
    expect(conn.isConnected()).toBe(false);
  });

  it("navegación profunda: declara nav, recibe path y reporta ruta con migas (re-enviada tras el handshake)", () => {
    const { win, parent, emit } = createFrameWindow();
    const onNavigate = vi.fn();
    const conn = connectToHost({ frameId: "react", sections: [{ id: "performance", label: "Rendimiento" }], nav: "frame", win, hostOrigin: HOST, onNavigate });
    expect(parent.postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: "FRAME_READY", nav: "frame" }), HOST);
    const trail = [
      { path: "performance", label: "Rendimiento" },
      { path: "performance/bench", label: "Banco de pruebas" },
    ];
    // Antes del handshake se guarda; al conectar se envía completa.
    conn.reportRoute("performance", { path: "performance/bench", trail });
    expect(parent.postMessage.mock.calls.filter(([m]) => m.type === "ROUTE")).toHaveLength(0);
    emit(createMessage({ type: "HOST_READY", frameId: "react", theme: "light" }));
    const routes = parent.postMessage.mock.calls.filter(([m]) => m.type === "ROUTE").map(([m]) => m);
    expect(routes).toEqual([expect.objectContaining({ section: "performance", path: "performance/bench", trail })]);
    expect(isFrameToHostMessage(routes[0])).toBe(true);
    // Misma ruta: no se duplica; otra demo de la misma sección: sí se envía.
    conn.reportRoute("performance", { path: "performance/bench", trail });
    conn.reportRoute("performance", { path: "performance/lazy", trail: [trail[0]!, { path: "performance/lazy", label: "Lazy" }] });
    expect(parent.postMessage.mock.calls.filter(([m]) => m.type === "ROUTE")).toHaveLength(2);

    emit(createMessage({ type: "NAVIGATE", section: "performance", path: "performance/bench" }));
    expect(onNavigate).toHaveBeenLastCalledWith("performance", "performance/bench");

    // Inicio del frame: sin migas. Se omite `trail` y el mensaje sigue siendo válido.
    conn.reportRoute("overview", { path: "overview", trail: [] });
    const home = parent.postMessage.mock.calls.map(([m]) => m).filter((m) => m.type === "ROUTE").at(-1);
    expect(home).toMatchObject({ section: "overview", path: "overview" });
    expect(home).not.toHaveProperty("trail");
    expect(isFrameToHostMessage(home)).toBe(true);
    conn.disconnect();
  });

  it("en modo standalone no publica mensajes", () => {
    const win = window;
    const spy = vi.spyOn(window, "postMessage");
    const conn = connectToHost({ frameId: "angular", sections: [], win });
    expect(conn.embedded).toBe(false);
    conn.reportInteraction("click");
    expect(spy).not.toHaveBeenCalled();
    conn.disconnect();
  });
});

describe("orígenes del host (producción)", () => {
  it("parsea listas separadas por comas y descarta entradas inválidas", () => {
    expect(parseOriginList(" https://a.vercel.app/ , https://b.dev/x, nope ,")).toEqual(["https://a.vercel.app", "https://b.dev"]);
    expect(parseOriginList(undefined)).toEqual([]);
  });

  it("usa el origen real del padre sólo si está autorizado", () => {
    const allowed = ["https://core.vercel.app", "https://www.dominio.dev"];
    expect(resolveHostOrigin(allowed, "https://www.dominio.dev")).toBe("https://www.dominio.dev");
    expect(resolveHostOrigin(allowed, "https://evil.test")).toBeNull();
    expect(resolveHostOrigin(allowed, null)).toBeNull();
    expect(resolveHostOrigin(["https://core.vercel.app"], null)).toBe("https://core.vercel.app");
  });

  it("no publica nada si el padre no está autorizado (nunca usa localhost en producción)", () => {
    const { win, parent } = createFrameWindow();
    Object.assign(win, { location: { ancestorOrigins: { length: 1, 0: "https://core.vercel.app" } } });
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const conn = connectToHost({ frameId: "react", sections: [], win });
    expect(conn.hostOrigin).toBeNull();
    expect(parent.postMessage).not.toHaveBeenCalled();
    expect(err).toHaveBeenCalled();
    conn.disconnect();
    err.mockRestore();
  });

  it("con lista de producción habla con el origen detectado", () => {
    const { win, parent } = createFrameWindow();
    Object.assign(win, { location: { ancestorOrigins: { length: 1, 0: "https://core.vercel.app" } } });
    const conn = connectToHost({ frameId: "vue", sections: [], win, hostOrigin: "http://localhost:3000,https://core.vercel.app" });
    expect(conn.hostOrigin).toBe("https://core.vercel.app");
    expect(parent.postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: "FRAME_READY" }), "https://core.vercel.app");
    conn.disconnect();
  });
});

describe("latido y desconexión", () => {
  it("responde FRAME_PONG al FRAME_PING de su frameId y anuncia FRAME_DISCONNECT en pagehide", () => {
    const { win, parent, emit } = createFrameWindow();
    const conn = connectToHost({ frameId: "svelte", sections: [], win, hostOrigin: HOST });
    emit(createMessage({ type: "FRAME_PING", frameId: "vue", nonce: 1 }));
    emit(createMessage({ type: "FRAME_PING", frameId: "svelte", nonce: 2 }));
    const pongs = parent.postMessage.mock.calls.filter(([m]) => m.type === "FRAME_PONG");
    expect(pongs).toHaveLength(1);
    expect(pongs[0]?.[0]).toMatchObject({ nonce: 2 });
    expect(isFrameToHostMessage(pongs[0]?.[0])).toBe(true);

    win.dispatchEvent(new Event("pagehide"));
    expect(parent.postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: "FRAME_DISCONNECT", reason: "pagehide" }), HOST);
    conn.disconnect();
  });
});

describe("derivePalette (paleta personalizada)", () => {
  /** PRNG determinista: los mismos 300 casos en cada ejecución. */
  function* seeds(n: number): Generator<PaletteSeed> {
    let x = 0x2f6b9d3;
    const next = () => ((x = (x * 1103515245 + 12345) >>> 0) & 0xffffff).toString(16).padStart(6, "0");
    for (let i = 0; i < n; i++) yield { base: `#${next()}`, ink: `#${next()}`, accent: `#${next()}` };
  }
  const AA: [string, string[]][] = [
    ...["--color-text", "--color-text-muted", "--color-text-subtle", "--color-primary-ink"].map((fg): [string, string[]] => [fg, ["--color-background", "--color-surface", "--color-surface-2", "--color-primary-soft"]]),
    ...["--color-danger", "--color-success", "--color-warning"].map((fg): [string, string[]] => [fg, ["--color-background", "--color-surface", "--color-surface-2", `${fg}-surface`]]),
    ...["professional", "complementary", "skill", "demo"].map((e): [string, string[]] => [`--color-evidence-${e}`, ["--color-background", "--color-surface"]]),
    ...["nextjs", "react", "angular", "vue", "svelte"].map((b): [string, string[]] => [`--brand-${b}-ink`, ["--color-background", "--color-surface"]]),
    ["--color-primary-foreground", ["--color-primary", "--color-primary-hover"]],
    ["--color-secondary-foreground", ["--color-secondary"]],
    ["--color-text-inverse", ["--color-surface-inverse"]],
    ["--color-accent-inverse", ["--color-surface-inverse"]],
  ];

  it("cualquier semilla produce pares AA (4,5:1) en claro y oscuro", () => {
    const failures: string[] = [];
    for (const seed of seeds(300)) {
      for (const mode of ["light", "dark"] as const) {
        const t = derivePalette(seed, mode) as Record<string, string>;
        for (const [fg, bgs] of AA) for (const bg of bgs) {
          const ratio = contrast(t[fg]!, t[bg]!);
          if (ratio < 4.5) failures.push(`${JSON.stringify(seed)} ${mode} ${fg}/${bg} ${ratio.toFixed(2)}`);
        }
      }
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });

  it("produce exactamente las claves declaradas", () => {
    expect(Object.keys(derivePalette({ base: "#ffffff", ink: "#000000", accent: "#00aa55" }, "light")).sort()).toEqual([...PALETTE_TOKEN_KEYS].sort());
  });
});

describe("extensiones de diagnóstico (PROBE, FRAME_REJECTED, appearance)", () => {
  const appearance = pickFrameAppearance({ ...DEFAULT_SETTINGS, density: "compact", radius: "round" });

  it("valida PROBE, PROBE_RESULT, FRAME_REJECTED y appearance", () => {
    expect(isHostToFrameMessage(createMessage({ type: "PROBE", frameId: "react", probe: "state", nonce: 1 }))).toBe(true);
    expect(isHostToFrameMessage(createMessage({ type: "PROBE", frameId: "react", probe: "rm -rf" as never, nonce: 1 }))).toBe(false);
    expect(isHostToFrameMessage(createMessage({ type: "THEME", theme: "dark", appearance }))).toBe(true);
    expect(isHostToFrameMessage(createMessage({ type: "THEME", theme: "dark", appearance: { ...appearance, density: "huge" } as never }))).toBe(false);
    expect(isHostToFrameMessage(createMessage({ type: "THEME", theme: "dark", appearance: { ...appearance, extra: "x" } as never }))).toBe(false);
    expect(isFrameToHostMessage(createMessage({ type: "PROBE_RESULT", frameId: "vue", probe: "state", nonce: 2, ok: true, detail: "theme=dark" }))).toBe(true);
    expect(isFrameToHostMessage(createMessage({ type: "FRAME_REJECTED", frameId: "vue", received: "THEME", reason: "esquema" }))).toBe(true);
  });

  it("explica el motivo de rechazo sólo para tráfico del canal del portafolio", () => {
    expect(explainHostToFrameRejection({ channel: "otro", type: "THEME" })).toBeNull();
    expect(explainHostToFrameRejection(createMessage({ type: "THEME", theme: "dark" }))).toBeNull();
    expect(explainHostToFrameRejection({ v: 1, channel: "portfolio", type: "THEME" })).toMatch(/versión/);
    expect(explainHostToFrameRejection({ v: PORTFOLIO_MESSAGE_VERSION, channel: "portfolio", type: "DROP_TABLE" })).toMatch(/tipo desconocido/);
    expect(explainHostToFrameRejection({ v: PORTFOLIO_MESSAGE_VERSION, channel: "portfolio", type: "THEME", theme: "blue" })).toMatch(/esquema/);
  });

  it("el frame aplica appearance, responde sondas y emite mensajes inválidos que el host rechaza", () => {
    const { win, parent, emit } = createFrameWindow();
    const conn = connectToHost({ frameId: "svelte", sections: [], win, hostOrigin: HOST });
    emit(createMessage({ type: "HOST_READY", frameId: "svelte", theme: "light", appearance }));
    expect(document.documentElement.getAttribute("data-density")).toBe("compact");
    expect(document.documentElement.getAttribute("data-radius")).toBe("round");

    emit(createMessage({ type: "PROBE", frameId: "svelte", probe: "state", nonce: 7 }));
    const result = parent.postMessage.mock.calls.map(([m]) => m).find((m) => m.type === "PROBE_RESULT");
    expect(result).toMatchObject({ nonce: 7, ok: true });
    expect(result.detail).toContain("density=compact");

    emit(createMessage({ type: "PROBE", frameId: "svelte", probe: "emit-invalid-schema", nonce: 8 }));
    const invalid = parent.postMessage.mock.calls.map(([m]) => m).find((m) => m.type === "RESIZE" && m.height === -1);
    expect(invalid).toBeDefined();
    expect(isFrameToHostMessage(invalid)).toBe(false);

    emit({ v: PORTFOLIO_MESSAGE_VERSION, channel: "portfolio", type: "THEME", theme: "blue" });
    const rejected = parent.postMessage.mock.calls.map(([m]) => m).find((m) => m.type === "FRAME_REJECTED");
    expect(rejected).toMatchObject({ received: "THEME" });
    expect(isFrameToHostMessage(rejected)).toBe(true);
    conn.disconnect();
  });
});

describe("configuración del visitante", () => {
  it("coerceSettings descarta valores inválidos sin lanzar", () => {
    expect(coerceSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(coerceSettings({ layout: "bento", density: "huge" })).toEqual({ ...DEFAULT_SETTINGS, layout: "bento" });
  });

  it("validateSettings es estricta con versión, campos y valores", () => {
    expect(validateSettings({ v: 1, settings: { layout: "minimal" } })).toMatchObject({ ok: true, value: { layout: "minimal" } });
    expect(validateSettings({ v: 2, settings: {} }).ok).toBe(false);
    expect(validateSettings({ v: 1, settings: { layout: "grid" } }).ok).toBe(false);
    expect(validateSettings({ v: 1, settings: { __proto__x: "1" } }).ok).toBe(false);
    expect(validateSettings("x").ok).toBe(false);
  });

  it("enlace compartible: ida y vuelta, y rechazo de valores manipulados", () => {
    const s = { ...DEFAULT_SETTINGS, layout: "immersive" as const, contrast: "high" as const };
    expect(decodeSettings(encodeSettings(s))).toEqual(s);
    expect(decodeSettings("not base64!")).toBeNull();
    expect(decodeSettings(btoa(JSON.stringify({ layout: "evil" })).replace(/=+$/, ""))).toBeNull();
  });

  it("el script sin destello aplica atributos válidos y descarta los inválidos", () => {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ layout: "workspace", density: "x" }));
    new Function(settingsInitSnippet())();
    expect(document.documentElement.getAttribute("data-layout")).toBe("workspace");
    expect(document.documentElement.getAttribute("data-density")).toBe(DEFAULT_SETTINGS.density);
    expect(document.documentElement.getAttribute("data-text-scale")).toBe("100");
    localStorage.removeItem(SETTINGS_STORAGE_KEY);
  });
});

describe("preset por defecto", () => {
  it("DEFAULT_SETTINGS es el único punto de partida: coerción vacía, diff vacío y restauración idempotente", () => {
    expect(coerceSettings({})).toEqual(DEFAULT_SETTINGS);
    expect(diffSettings(DEFAULT_SETTINGS)).toEqual({});
    const changed = coerceSettings({ layout: "bento", density: "compact" });
    expect(Object.keys(diffSettings(changed)).sort()).toEqual(["density", "layout"]);
    expect(coerceSettings(diffSettings({ ...DEFAULT_SETTINGS }))).toEqual(DEFAULT_SETTINGS);
    expect(Object.isFrozen(DEFAULT_SETTINGS)).toBe(true);
  });
});

describe("registro compartido (RECORD_PUSH / RECORD_STATE)", () => {
  const current = { record: { ...INITIAL_RECORD }, revision: 3 };

  it("acepta un cambio sobre la revisión vigente, incrementa la revisión y fija el editor", () => {
    const d = decideRecordPush(current, { record: { ...INITIAL_RECORD, title: "Nuevo título válido" }, baseRevision: 3, from: "react" });
    expect(d.status).toBe("synced");
    expect(d.revision).toBe(4);
    expect(d.record.updatedBy).toBe("react");
  });

  it("rechaza registros inválidos sin tocar el vigente y explica el motivo", () => {
    const d = decideRecordPush(current, { record: { ...INITIAL_RECORD, estimate: 0, extra: 1 }, baseRevision: 3, from: "angular" });
    expect(d.status).toBe("rejected");
    expect(d.revision).toBe(3);
    expect(d.record).toEqual(current.record);
    if (d.status === "rejected") expect(d.reasons.join(" ")).toMatch(/estimate.*|extra/);
  });

  it("detecta conflictos de concurrencia (bloqueo optimista)", () => {
    const d = decideRecordPush(current, { record: { ...INITIAL_RECORD }, baseRevision: 2, from: "angular" });
    expect(d.status).toBe("conflict");
  });

  it("aplica la regla cruzada entre campos", () => {
    expect(explainRecord({ ...INITIAL_RECORD, status: "aprobada", priority: "alta", estimate: 250 })).toHaveLength(1);
  });

  it("valida el sobre de los mensajes nuevos en ambos sentidos", () => {
    expect(isFrameToHostMessage(createMessage({ type: "RECORD_PUSH", frameId: "angular", record: { ...INITIAL_RECORD }, baseRevision: 0 }))).toBe(true);
    expect(isFrameToHostMessage({ ...createMessage({ type: "RECORD_PUSH", frameId: "angular", record: {}, baseRevision: 0 }), baseRevision: -1 })).toBe(false);
    expect(isHostToFrameMessage(createMessage({ type: "RECORD_STATE", frameId: "react", record: { ...INITIAL_RECORD }, revision: 1, status: "synced" }))).toBe(true);
    // El host nunca difunde un registro que no cumple las reglas.
    expect(isHostToFrameMessage({ ...createMessage({ type: "RECORD_STATE", frameId: "react", record: { ...INITIAL_RECORD }, revision: 1, status: "synced" }), record: { id: "x" } })).toBe(false);
  });
});