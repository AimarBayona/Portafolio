import { useSyncExternalStore } from "react";

export type SyncMeta = {
  /** El estado inicial se restauró desde sessionStorage. */
  hydrated: boolean;
  /** Mensajes de otras pestañas aplicados vía BroadcastChannel. */
  received: number;
  /** BroadcastChannel disponible en este navegador. */
  channel: boolean;
};

export type Store<S, A> = {
  getState: () => S;
  getMeta: () => SyncMeta;
  dispatch: (action: A) => void;
  subscribe: (listener: () => void) => () => void;
};

type Options<S> = {
  /** Clave de sessionStorage; sin ella no hay persistencia. */
  persistKey?: string;
  /** Nombre del BroadcastChannel para sincronizar pestañas del mismo origen. */
  channelName?: string;
  /** Valida datos externos (storage, mensajes) antes de aceptarlos como estado. */
  validate: (value: unknown) => value is S;
};

/**
 * Store externo mínimo (sin librerías): reducer puro + suscripción + persistencia +
 * sincronización entre pestañas. React lo consume con useSyncExternalStore, que garantiza
 * lecturas consistentes durante renders concurrentes (sin tearing).
 */
export function createStore<S, A>(reducer: (state: S, action: A) => S, initial: S, options: Options<S>): Store<S, A> {
  const listeners = new Set<() => void>();
  let meta: SyncMeta = { hydrated: false, received: 0, channel: false };

  const read = (): S | null => {
    if (!options.persistKey) return null;
    try {
      const raw = sessionStorage.getItem(options.persistKey);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      return options.validate(parsed) ? parsed : null;
    } catch {
      return null; // almacenamiento bloqueado o JSON corrupto: se ignora
    }
  };

  const restored = read();
  let state = restored ?? initial;
  meta = { ...meta, hydrated: restored !== null };

  const persist = () => {
    if (!options.persistKey) return;
    try {
      sessionStorage.setItem(options.persistKey, JSON.stringify(state));
    } catch {
      /* cuota excedida o modo privado: la app sigue funcionando sin persistencia */
    }
  };

  const emit = () => listeners.forEach((l) => l());

  const channel = options.channelName && typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(options.channelName) : null;
  if (channel) {
    meta = { ...meta, channel: true };
    channel.onmessage = (event: MessageEvent<unknown>) => {
      if (!options.validate(event.data)) return;
      state = event.data;
      meta = { ...meta, received: meta.received + 1 };
      persist();
      emit(); // no se reenvía: evita bucles entre pestañas
    };
  }

  return {
    getState: () => state,
    getMeta: () => meta,
    dispatch(action) {
      const next = reducer(state, action);
      if (Object.is(next, state)) return;
      state = next;
      persist();
      channel?.postMessage(state);
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Suscripción con selector: el componente sólo re-renderiza si cambia el valor seleccionado. */
export function useStore<S, A, T>(store: Store<S, A>, selector: (state: S) => T): T {
  const get = () => selector(store.getState());
  return useSyncExternalStore(store.subscribe, get, get); // 3.er argumento: snapshot para SSR/hidratación
}

export function useStoreMeta<S, A>(store: Store<S, A>): SyncMeta {
  return useSyncExternalStore(store.subscribe, store.getMeta, store.getMeta);
}
