import { describe, expect, it } from "vitest";
import {
  closeTab,
  coerceExperience,
  decodeExperience,
  defaultExperience,
  defaultWorkspace,
  encodeExperience,
  MAX_TABS,
  normalizeOverride,
  openApp,
  parseAddress,
  pushSection,
  resolveAppPreferences,
  setLayout,
  showTab,
  stepHistory,
  validateExperience,
} from "./experience";
import { DEFAULT_SETTINGS, pickFrameAppearance } from "./settings";

const URLS = { react: "https://r.example.app", angular: "https://a.example.app", vue: "https://v.example.app", svelte: "https://s.example.app" };

describe("workspace", () => {
  it("abre apps en el panel con foco y respeta el límite de pestañas", () => {
    let ws = openApp(defaultWorkspace(), "react");
    expect(ws.panes).toEqual(["t1"]);
    for (let i = 0; i < MAX_TABS + 3; i++) ws = openApp(ws, "vue");
    expect(ws.tabs.length).toBe(MAX_TABS);
    expect(ws.panes[0]).toBe(ws.tabs.at(-1)?.id);
  });

  it("cambia de distribución conservando visibles y rellenando con ocultas", () => {
    let ws = openApp(openApp(defaultWorkspace(), "react"), "angular");
    ws = setLayout(ws, "split");
    expect(ws.panes).toEqual(["t2", "t1"]);
    ws = setLayout(ws, "grid");
    expect(ws.panes).toEqual(["t2", "t1", null, null]);
    ws = setLayout(ws, "single");
    expect(ws.panes).toEqual(["t2"]);
  });

  it("intercambia paneles al mostrar una pestaña visible en otro", () => {
    let ws = setLayout(openApp(openApp(defaultWorkspace(), "react"), "vue"), "split");
    ws = showTab(ws, "t1", 0);
    expect(ws.panes).toEqual(["t1", "t2"]);
  });

  it("al cerrar, el panel muestra una pestaña oculta", () => {
    let ws = openApp(openApp(defaultWorkspace(), "react"), "vue");
    ws = closeTab(ws, "t2");
    expect(ws.panes).toEqual(["t1"]);
    expect(ws.tabs.map((t) => t.id)).toEqual(["t1"]);
  });

  it("historial con atrás/adelante y descarte del futuro", () => {
    let ws = openApp(defaultWorkspace(), "react", "overview");
    ws = pushSection(pushSection(ws, "t1", "forms"), "t1", "perf");
    const back = stepHistory(ws, "t1", -1);
    expect(back.section).toBe("forms");
    ws = pushSection(back.ws, "t1", "state");
    expect(ws.tabs[0]?.history).toEqual(["overview", "forms", "state"]);
    expect(stepHistory(ws, "t1", 1).section).toBeNull();
  });
});

describe("preferencias", () => {
  const global = { theme: "light" as const, palette: "ivory" as const, appearance: pickFrameAppearance(DEFAULT_SETTINGS) };

  it("la app sobrescribe sólo lo indicado y hereda el resto", () => {
    const r = resolveAppPreferences(global, { theme: "dark", appearance: { density: "compact" } });
    expect(r.theme).toBe("dark");
    expect(r.palette).toBe("ivory");
    expect(r.appearance.density).toBe("compact");
    expect(r.appearance.radius).toBe(DEFAULT_SETTINGS.radius);
    expect(r.overridden).toEqual(["theme", "density"]);
  });

  it("normaliza «heredar» a ninguna sobrescritura", () => {
    expect(normalizeOverride({ appearance: { density: undefined } })).toBeUndefined();
  });

  it("validación estricta rechaza campos desconocidos y valores no admitidos", () => {
    const bad = validateExperience({ v: 1, apps: { react: { theme: "neon", foo: 1 }, nexus: {} } });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors.length).toBe(3);
    expect(validateExperience({ ...defaultExperience(), apps: { vue: { palette: "ocean" } } }).ok).toBe(true);
  });

  it("lectura tolerante por bloques", () => {
    const x = coerceExperience({ v: 1, apps: { react: { theme: "dark" } }, workspace: { layout: "nope" }, profiles: "x" });
    expect(x.apps).toEqual({ react: { theme: "dark" } });
    expect(x.workspace).toEqual(defaultWorkspace());
    expect(x.profiles).toEqual([]);
  });

  it("enlace compartible ida y vuelta, sin perfiles y con historial recortado", () => {
    let ws = openApp(defaultWorkspace(), "svelte", "intro");
    ws = pushSection(ws, "t1", "runes");
    const prefs = { ...defaultExperience(), apps: { svelte: { theme: "dark" as const } }, workspace: ws, profiles: [{ name: "p", apps: {} }] };
    const decoded = decodeExperience(encodeExperience(prefs));
    expect(decoded?.apps).toEqual(prefs.apps);
    expect(decoded?.profiles).toEqual([]);
    expect(decoded?.workspace.tabs[0]?.history).toEqual(["runes"]);
    expect(decodeExperience("%%%")).toBeNull();
  });
});

describe("barra de direcciones", () => {
  it("reconoce apps por nombre y por origen, y deriva lo demás a apertura externa", () => {
    expect(parseAddress("react#forms", URLS)).toEqual({ kind: "app", app: "react", section: "forms" });
    expect(parseAddress("https://v.example.app/#composables", URLS)).toEqual({ kind: "app", app: "vue", section: "composables" });
    expect(parseAddress("github.com/x", URLS)).toEqual({ kind: "external", url: "https://github.com/x" });
    expect(parseAddress("javascript:alert(1)", URLS).kind).toBe("invalid");
  });
});
