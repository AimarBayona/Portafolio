import { afterEach, describe, expect, it, vi } from "vitest";
import {
  connectToHost,
  createMessage,
  isFrameToHostMessage,
  isHostToFrameMessage,
  readFrameMessage,
  PORTFOLIO_MESSAGE_VERSION,
} from "./index";

const HOST = "http://localhost:3000";

describe("esquemas de mensajes", () => {
  it("acepta mensajes host → frame válidos", () => {
    expect(isHostToFrameMessage(createMessage({ type: "HOST_READY", frameId: "react", theme: "dark" }))).toBe(true);
    expect(isHostToFrameMessage(createMessage({ type: "THEME", theme: "light" }))).toBe(true);
    expect(isHostToFrameMessage(createMessage({ type: "NAVIGATE", section: "cases" }))).toBe(true);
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
