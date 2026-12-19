import { memo, useMemo, useReducer, useState } from "react";
import { useHost } from "../../host/context";
import { useRenderCount } from "../../shared/hooks/useRenderCount";
import { Button } from "../../shared/ui/Button";
import { JsonView, Panel, RenderBadge } from "../../shared/ui/Controls";
import { DemoFrame } from "../../shared/ui/DemoFrame";
import { cartReducer, formatMoney, initialCart, PRODUCTS, selectCount, selectCurrency, selectQty, selectTotalUsd, type CartAction, type ProductId } from "./cart";
import { CartContext, cartStore, useCartContext } from "./cartStore";
import { useStore, useStoreMeta } from "./createStore";
import labSrc from "./StateLab.tsx?raw";
import cartSrc from "./cart.ts?raw";
import storeSrc from "./createStore.ts?raw";
import cartStoreSrc from "./cartStore.ts?raw";

const cell = "flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm";
const qtyBtn = "inline-flex size-9 items-center justify-center rounded-full border border-border-strong text-foreground hover:bg-surface-2";

function QtyControls({ name, qty, onInc, onDec }: { name: string; qty: number; onInc: () => void; onDec: () => void }) {
  return (
    <span className="flex items-center gap-1">
      <button type="button" className={qtyBtn} onClick={onDec} aria-label={`Quitar un ${name}`}>
        −
      </button>
      <span className="min-w-6 text-center font-mono" aria-label={`Cantidad de ${name}`}>
        {qty}
      </span>
      <button type="button" className={qtyBtn} onClick={onInc} aria-label={`Añadir un ${name}`}>
        +
      </button>
    </span>
  );
}

/** Estado local: escribir aquí sólo re-renderiza este componente. */
function LocalNote() {
  const renders = useRenderCount<HTMLSpanElement>();
  const [note, setNote] = useState("");
  return (
    <label className={`${cell} flex-col items-stretch`}>
      <span className="flex justify-between gap-2">
        <span className="text-muted-foreground">Nota local (useState)</span>
        <RenderBadge counterRef={renders} />
      </span>
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Escribe: sólo cambia este contador"
        className="min-h-10 rounded-md border border-border-strong bg-surface px-3 text-foreground placeholder:text-subtle-foreground"
      />
    </label>
  );
}

// ───────────── Variante Context: un valor único; cualquier cambio notifica a todos ─────────────

const CtxRow = memo(function CtxRow({ id, name }: { id: ProductId; name: string }) {
  const renders = useRenderCount<HTMLSpanElement>();
  const { state, dispatch } = useCartContext();
  return (
    <div className={cell}>
      <span className="text-foreground">{name}</span>
      <QtyControls name={name} qty={state.qty[id]} onInc={() => dispatch({ type: "inc", id })} onDec={() => dispatch({ type: "dec", id })} />
      <RenderBadge counterRef={renders} />
    </div>
  );
});

const CtxSummary = memo(function CtxSummary() {
  const renders = useRenderCount<HTMLSpanElement>();
  const { state } = useCartContext();
  return (
    <div className={cell}>
      <span className="text-muted-foreground">Derivado</span>
      <span className="font-mono text-foreground">
        {selectCount(state)} uds · {formatMoney(selectTotalUsd(state), state.currency)}
      </span>
      <RenderBadge counterRef={renders} />
    </div>
  );
});

const ContextColumn = memo(function ContextColumn() {
  return (
    <div className="grid content-start gap-2">
      <h3 className="text-sm font-medium text-foreground">Context + useReducer</h3>
      <p className="text-xs text-muted-foreground">memo no evita el render: el consumidor depende del objeto completo del Context.</p>
      {PRODUCTS.map((p) => (
        <CtxRow key={p.id} id={p.id} name={p.name} />
      ))}
      <CtxSummary />
      <LocalNote />
    </div>
  );
});

// ───────────── Variante store externo: cada componente se suscribe a un selector ─────────────

const StoreRow = memo(function StoreRow({ id, name }: { id: ProductId; name: string }) {
  const renders = useRenderCount<HTMLSpanElement>();
  const qty = useStore(cartStore, selectQty(id));
  return (
    <div className={cell}>
      <span className="text-foreground">{name}</span>
      <QtyControls name={name} qty={qty} onInc={() => cartStore.dispatch({ type: "inc", id })} onDec={() => cartStore.dispatch({ type: "dec", id })} />
      <RenderBadge counterRef={renders} />
    </div>
  );
});

const StoreSummary = memo(function StoreSummary() {
  const renders = useRenderCount<HTMLSpanElement>();
  const count = useStore(cartStore, selectCount);
  const total = useStore(cartStore, selectTotalUsd);
  const currency = useStore(cartStore, selectCurrency);
  return (
    <div className={cell}>
      <span className="text-muted-foreground">Derivado</span>
      <span className="font-mono text-foreground">
        {count} uds · {formatMoney(total, currency)}
      </span>
      <RenderBadge counterRef={renders} />
    </div>
  );
});

const StoreColumn = memo(function StoreColumn() {
  return (
    <div className="grid content-start gap-2">
      <h3 className="text-sm font-medium text-foreground">Store externo + selectores</h3>
      <p className="text-xs text-muted-foreground">useSyncExternalStore: sólo re-renderiza quien ve cambiar su valor seleccionado.</p>
      {PRODUCTS.map((p) => (
        <StoreRow key={p.id} id={p.id} name={p.name} />
      ))}
      <StoreSummary />
      <LocalNote />
    </div>
  );
});

function StoreInspector({ contextState }: { contextState: unknown }) {
  const state = useStore(cartStore, (s) => s);
  const meta = useStoreMeta(cartStore);
  const [stored, setStored] = useState<string | null>(null);
  return (
    <>
      <Panel tour="store-snapshot" title="Store externo (getSnapshot)">
        <JsonView label="Estado del store externo" value={state} />
      </Panel>
      <Panel title="Context (useReducer)">
        <JsonView label="Estado del Context" value={contextState} />
      </Panel>
      <Panel
        title="Persistencia y sincronización"
        actions={
          <button type="button" className="text-xs text-muted-foreground underline" onClick={() => setStored(sessionStorage.getItem("react-lab:cart"))}>
            Leer sessionStorage
          </button>
        }
      >
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs">
          <dt className="text-muted-foreground">Restaurado al cargar</dt>
          <dd className="text-foreground">{meta.hydrated ? "sí (sessionStorage)" : "no (estado inicial)"}</dd>
          <dt className="text-muted-foreground">BroadcastChannel</dt>
          <dd className="text-foreground">{meta.channel ? "activo" : "no disponible"}</dd>
          <dt className="text-muted-foreground">Mensajes de otras pestañas</dt>
          <dd className="font-mono text-foreground">{meta.received}</dd>
          {stored !== null ? (
            <>
              <dt className="text-muted-foreground">react-lab:cart</dt>
              <dd className="break-all font-mono text-foreground">{stored || "(vacío)"}</dd>
            </>
          ) : null}
        </dl>
        <p className="mt-2 text-xs text-muted-foreground">
          Recarga la página: el store externo conserva su estado y el Context vuelve al inicial. Abre esta app en otra pestaña para ver la sincronización.
        </p>
      </Panel>
    </>
  );
}

export function StateLab() {
  const { reportInteraction } = useHost();
  const renders = useRenderCount<HTMLSpanElement>();
  const [ctxState, ctxDispatch] = useReducer(cartReducer, initialCart);
  const [epoch, setEpoch] = useState(0);
  // Valor memoizado: el Context sólo cambia cuando cambia el estado, no en cada render del padre.
  const ctxValue = useMemo(() => ({ state: ctxState, dispatch: ctxDispatch }), [ctxState]);

  const both = (action: CartAction, label: string) => {
    ctxDispatch(action);
    cartStore.dispatch(action);
    reportInteraction("state-lab-action", label);
  };

  const preview = (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => both({ type: "inc", id: "cable" }, "+1 cable (ambas)")}>
          +1 cable en ambas
        </Button>
        <Button variant="outline" onClick={() => both({ type: "currency", currency: ctxState.currency === "USD" ? "EUR" : "USD" }, "moneda")}>
          Moneda: {ctxState.currency}
        </Button>
        <Button variant="outline" onClick={() => both({ type: "clear" }, "vaciar")}>
          Vaciar
        </Button>
        <Button variant="outline" onClick={() => setEpoch((e) => e + 1)}>
          Reiniciar contadores
        </Button>
        <RenderBadge counterRef={renders} label="padre" />
      </div>
      <CartContext value={ctxValue}>
        <div key={epoch} className="grid gap-4 md:grid-cols-2">
          <ContextColumn />
          <StoreColumn />
        </div>
      </CartContext>
      <p className="text-xs text-muted-foreground">
        La moneda se aplica a las dos variantes con el botón superior; el store externo puede tener otra moneda si se restauró de sessionStorage. Los
        contadores parpadean en cada commit del componente. En desarrollo, StrictMode duplica el primer montaje.
      </p>
    </div>
  );

  return (
    <DemoFrame
      id="state-lab"
      title="Context frente a store externo"
      summary="Mismo reducer, dos formas de distribuir el estado. Pulsa + en una fila de cada columna y compara qué contadores cambian."
      preview={preview}
      inspector={<StoreInspector contextState={ctxState} />}
      sources={[
        { path: "features/state/createStore.ts", code: storeSrc },
        { path: "features/state/cart.ts", code: cartSrc },
        { path: "features/state/cartStore.ts", code: cartStoreSrc },
        { path: "features/state/StateLab.tsx", code: labSrc },
      ]}
      decision={{
        problem: "Un Context con un objeto de estado global re-renderiza a todos sus consumidores en cada cambio, aunque sólo usen una parte.",
        decision: "Context para valores de baja frecuencia (tema, sesión); store externo con useSyncExternalStore y selectores para estado compartido de alta frecuencia.",
        tradeoffs: [
          "Los selectores deben devolver primitivos o referencias estables",
          "El store vive fuera de React: el reset y los tests requieren API propia",
          "Partir el Context en varios también funciona, a costa de más providers",
        ],
      }}
    />
  );
}
