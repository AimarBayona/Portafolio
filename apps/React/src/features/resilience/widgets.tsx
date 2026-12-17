import { useEffect, useRef, useState } from "react";
import { useHost } from "../../host/context";
import { Button } from "../../shared/ui/Button";
import { Segmented, Switch } from "../../shared/ui/Controls";
import { faults, fetchDeployments, type Deployment } from "./fake-service";
import { withRetry } from "./retry";

export type OnEvent = (name: string, detail?: string) => void;

// ───────────────────── Datos remotos: carga, vacío, error y reintentos ─────────────────────

/** Unión discriminada: cada estado lleva sólo los datos que le corresponden. */
type Remote =
  | { status: "idle" }
  | { status: "loading"; attempt: number }
  | { status: "success"; data: Deployment[] }
  | { status: "empty" }
  | { status: "error"; message: string; attempts: number };

type Failures = "0" | "1" | "2" | "4";
const RETRIES = 3;

export function RetryWidget({ onEvent }: { onEvent: OnEvent }) {
  const [state, setState] = useState<Remote>({ status: "idle" });
  const [failures, setFailures] = useState<Failures>("2");
  const [empty, setEmpty] = useState(false);
  const controller = useRef<AbortController | null>(null);

  // Cancelar la petición en curso al desmontar (evita setState sobre un componente muerto).
  useEffect(() => () => controller.current?.abort(), []);

  const load = async () => {
    controller.current?.abort();
    const ac = new AbortController();
    controller.current = ac;
    faults.failNext = Number(failures);
    faults.empty = empty;
    setState({ status: "loading", attempt: 1 });
    onEvent("remoto · petición", `fallos programados=${failures}, vacío=${empty}`);
    let attempts = 1;
    try {
      const data = await withRetry(
        (attempt) => {
          attempts = attempt;
          setState({ status: "loading", attempt });
          return fetchDeployments(ac.signal);
        },
        {
          retries: RETRIES,
          baseMs: 300,
          signal: ac.signal,
          onRetry: ({ attempt, delayMs, error }) => onEvent(`remoto · intento ${attempt} falló`, `${(error as Error).message}; reintento en ${delayMs} ms`),
        },
      );
      if (ac.signal.aborted) return;
      setState(data.length ? { status: "success", data } : { status: "empty" });
      onEvent("remoto · ok", `${data.length} elementos tras ${attempts} intento(s)`);
    } catch (error) {
      if (ac.signal.aborted) return;
      const message = error instanceof Error ? error.message : String(error);
      setState({ status: "error", message, attempts });
      onEvent("remoto · error definitivo", `${attempts} intentos`);
    }
  };

  return (
    <div className="grid gap-3">
      <div className="grid gap-2">
        <Segmented<Failures>
          label="Fallos antes de responder"
          value={failures}
          onChange={setFailures}
          options={(["0", "1", "2", "4"] as const).map((v) => ({ value: v, label: v }))}
        />
        <Switch label="Respuesta vacía" checked={empty} onChange={setEmpty} />
        <div>
          <Button onClick={load} disabled={state.status === "loading"}>
            Cargar
          </Button>
        </div>
      </div>
      <div className="min-h-24 rounded-md border border-dashed border-border-strong p-3 text-sm" aria-live="polite">
        {state.status === "idle" ? <p className="text-muted-foreground">Sin datos. Pulsa Cargar.</p> : null}
        {state.status === "loading" ? (
          <div role="status" className="grid gap-2">
            <p className="text-muted-foreground">
              Cargando… intento {state.attempt} de {RETRIES + 1}
            </p>
            <div className="pf-skeleton h-4" />
            <div className="pf-skeleton h-4 w-2/3" />
          </div>
        ) : null}
        {state.status === "empty" ? <p className="text-muted-foreground">La respuesta no contiene elementos. Estado vacío explícito, distinto de error.</p> : null}
        {state.status === "success" ? (
          <ul className="grid gap-1 font-mono text-xs">
            {state.data.map((d) => (
              <li key={d.id} className="flex justify-between gap-2 border-b border-border pb-1">
                <span className="text-foreground">{d.service}</span>
                <span className="text-muted-foreground">v{d.version}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {state.status === "error" ? (
          <div role="alert" className="grid gap-2">
            <p className="font-medium text-danger">Falló tras {state.attempts} intentos</p>
            <p className="text-foreground">{state.message}</p>
            <div>
              <Button variant="outline" onClick={load}>
                Reintentar
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ───────────────────── Fallo de render y fallo en manejador de eventos ─────────────────────

function Counter({ value, crash }: { value: number; crash: boolean }) {
  if (crash) throw new Error(`Render inválido con contador=${value} (fallo provocado)`);
  return <p className="font-mono text-3xl text-foreground">{value}</p>;
}

export function CrashWidget({ onEvent, crash, onCrash }: { onEvent: OnEvent; crash: boolean; onCrash: () => void }) {
  const { reportError } = useHost();
  const [count, setCount] = useState(0);
  const [handlerError, setHandlerError] = useState<string | null>(null);
  return (
    <div className="grid gap-3">
      <Counter value={count} crash={crash} />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setCount((c) => c + 1)}>
          +1
        </Button>
        <Button variant="danger" onClick={onCrash}>
          Fallo en render
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            // Los Error Boundaries no capturan errores de manejadores: try/catch explícito.
            try {
              throw new Error("Fallo en manejador de eventos (provocado)");
            } catch (error) {
              reportError(error);
              setHandlerError((error as Error).message);
              onEvent("contador · error en evento", "try/catch + reportError (el boundary no lo ve)");
            }
          }}
        >
          Fallo en evento
        </Button>
      </div>
      {handlerError ? (
        <p role="alert" className="rounded-md bg-warning-surface p-2 text-xs text-foreground">
          {handlerError}: capturado con try/catch; la UI sigue operativa.
        </p>
      ) : null}
    </div>
  );
}

// ───────────────────── Latido: prueba de que el resto sigue vivo ─────────────────────

export function Heartbeat() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="grid gap-1">
      <p className="font-mono text-3xl text-foreground" aria-live="off">
        {seconds}s
      </p>
      <p className="text-xs text-muted-foreground">Intervalo independiente. Si un fallo tumbara la pantalla, este contador se detendría.</p>
    </div>
  );
}
