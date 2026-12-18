import { afterEach, describe, expect, it, vi } from "vitest";
import { buildSignupSchema, INITIAL_VALUES } from "./forms/signup";
import { visibleRange } from "./performance/virtual-range";
import { backoffDelay, withRetry } from "./resilience/retry";
import { cartReducer, initialCart, isCartState, selectCount, selectTotalUsd } from "./state/cart";

/** Línea base de la lógica pura del laboratorio (sin DOM). */
describe("visibleRange", () => {
  it("monta sólo la ventana visible más el overscan", () => {
    expect(visibleRange(0, 100, 10, 1000, 2)).toEqual({ first: 0, last: 12 });
    expect(visibleRange(500, 100, 10, 1000, 2)).toEqual({ first: 48, last: 62 });
  });

  it("acota un scrollTop obsoleto cuando la lista se acorta (regresión)", () => {
    // Antes: con 20 filas y scrollTop 5000 la ventana quedaba vacía (first > total).
    const { first, last } = visibleRange(5000, 100, 10, 20, 2);
    expect(last).toBe(20);
    expect(first).toBeLessThan(last);
    expect(visibleRange(5000, 100, 10, 5, 2)).toEqual({ first: 0, last: 5 });
  });
});

describe("cartReducer y selectores", () => {
  it("incrementa, decrementa sin negativos y vacía", () => {
    let s = cartReducer(initialCart, { type: "inc", id: "cable" });
    s = cartReducer(s, { type: "inc", id: "cable" });
    s = cartReducer(s, { type: "dec", id: "monitor" });
    expect(s.qty).toEqual({ teclado: 0, monitor: 0, cable: 2 });
    expect(selectCount(s)).toBe(2);
    expect(selectTotalUsd(s)).toBeGreaterThan(0);
    expect(cartReducer(s, { type: "clear" }).qty).toEqual(initialCart.qty);
  });

  it("valida el estado restaurado de almacenamiento", () => {
    expect(isCartState(initialCart)).toBe(true);
    expect(isCartState({ qty: { teclado: "x" }, currency: "USD" })).toBe(false);
    expect(isCartState(null)).toBe(false);
  });
});

describe("withRetry", () => {
  afterEach(() => vi.useRealTimers());

  it("calcula backoff exponencial con jitter acotado", () => {
    expect(backoffDelay(1, 100, 0)).toBe(100);
    expect(backoffDelay(3, 100, 0)).toBe(400);
    expect(backoffDelay(1, 100, 1)).toBe(130);
  });

  it("reintenta hasta tener éxito e informa cada reintento", async () => {
    vi.useFakeTimers();
    const onRetry = vi.fn();
    let calls = 0;
    const promise = withRetry(
      async () => {
        calls++;
        if (calls < 3) throw new Error("fallo");
        return "ok";
      },
      { retries: 3, baseMs: 10, signal: new AbortController().signal, onRetry },
    );
    await vi.runAllTimersAsync();
    await expect(promise).resolves.toBe("ok");
    expect(onRetry).toHaveBeenCalledTimes(2);
  });

  it("se rinde tras agotar los reintentos", async () => {
    vi.useFakeTimers();
    const promise = withRetry(() => Promise.reject(new Error("siempre")), { retries: 1, baseMs: 10, signal: new AbortController().signal });
    const assertion = expect(promise).rejects.toThrow("siempre");
    await vi.runAllTimersAsync();
    await assertion;
  });
});

describe("esquema de alta", () => {
  it("valida campos y reglas entre campos", () => {
    const schema = buildSignupSchema({ phoneRequired: false });
    const result = schema.validate({ ...INITIAL_VALUES, email: "no-es-correo", password: "abc12345", confirm: "otra" }, ["email", "confirm"]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.email).toBeTruthy();
      expect(result.errors.confirm).toBeTruthy();
    }
  });

  it("el teléfono pasa a ser obligatorio al reconstruir el esquema", () => {
    const values = { ...INITIAL_VALUES, phone: "" };
    expect(buildSignupSchema({ phoneRequired: false }).validateField("phone", values)).toBeNull();
    expect(buildSignupSchema({ phoneRequired: true }).validateField("phone", values)).toBeTruthy();
  });
});
