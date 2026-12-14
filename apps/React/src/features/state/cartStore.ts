import { createContext, use, type Dispatch } from "react";
import { cartReducer, initialCart, isCartState, type CartAction, type CartState } from "./cart";
import { createStore } from "./createStore";

/** Variante A: store externo de módulo, persistido y sincronizado entre pestañas. */
export const cartStore = createStore(cartReducer, initialCart, {
  persistKey: "react-lab:cart",
  channelName: "react-lab:cart",
  validate: isCartState,
});

/** Variante B: el mismo reducer servido por Context (un único valor para todos). */
export type CartContextValue = { state: CartState; dispatch: Dispatch<CartAction> };
export const CartContext = createContext<CartContextValue | null>(null);

export function useCartContext() {
  const ctx = use(CartContext);
  if (!ctx) throw new Error("useCartContext requiere <CartContext>");
  return ctx;
}
