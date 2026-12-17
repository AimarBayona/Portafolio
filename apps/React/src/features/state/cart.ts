/**
 * Dominio del laboratorio de estado: tipos, reducer puro y selectores. Lo comparten la
 * variante con Context y la variante con store externo (misma lógica, distinto transporte).
 */
export type Currency = "USD" | "EUR";
export type ProductId = "teclado" | "monitor" | "cable";
export type CartState = { qty: Record<ProductId, number>; currency: Currency };
export type CartAction =
  | { type: "inc"; id: ProductId }
  | { type: "dec"; id: ProductId }
  | { type: "currency"; currency: Currency }
  | { type: "clear" };

/** Catálogo ficticio para la demo. */
export const PRODUCTS: { id: ProductId; name: string; priceUsd: number }[] = [
  { id: "teclado", name: "Teclado", priceUsd: 49 },
  { id: "monitor", name: "Monitor", priceUsd: 189 },
  { id: "cable", name: "Cable USB-C", priceUsd: 9 },
];

/** Tipo de cambio fijo e ilustrativo (no es una cotización real). */
const EUR_PER_USD = 0.9;

export const initialCart: CartState = { qty: { teclado: 0, monitor: 0, cable: 0 }, currency: "USD" };

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "inc":
      return { ...state, qty: { ...state.qty, [action.id]: state.qty[action.id] + 1 } };
    case "dec":
      if (state.qty[action.id] === 0) return state; // sin cambio → misma referencia → sin notificación
      return { ...state, qty: { ...state.qty, [action.id]: state.qty[action.id] - 1 } };
    case "currency":
      return state.currency === action.currency ? state : { ...state, currency: action.currency };
    case "clear":
      return { ...state, qty: { ...initialCart.qty } };
  }
}

/** Guardia de tipos para datos rehidratados (sessionStorage / BroadcastChannel). */
export function isCartState(value: unknown): value is CartState {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const qty = v["qty"] as Record<string, unknown> | undefined;
  return (
    (v["currency"] === "USD" || v["currency"] === "EUR") &&
    typeof qty === "object" &&
    qty !== null &&
    PRODUCTS.every((p) => typeof qty[p.id] === "number" && Number.isInteger(qty[p.id]) && (qty[p.id] as number) >= 0)
  );
}

// Selectores: devuelven primitivos para que useSyncExternalStore compare con Object.is.
export const selectQty = (id: ProductId) => (s: CartState) => s.qty[id];
export const selectCurrency = (s: CartState) => s.currency;
export const selectCount = (s: CartState) => PRODUCTS.reduce((n, p) => n + s.qty[p.id], 0);
export const selectTotalUsd = (s: CartState) => PRODUCTS.reduce((n, p) => n + s.qty[p.id] * p.priceUsd, 0);

export function formatMoney(usd: number, currency: Currency) {
  const amount = currency === "USD" ? usd : usd * EUR_PER_USD;
  return new Intl.NumberFormat("es-CO", { style: "currency", currency }).format(amount);
}
