/**
 * Reintentos con backoff exponencial y jitter, cancelables con AbortSignal.
 * Independiente de React: se puede probar con temporizadores falsos.
 */
export type RetryOptions = {
  retries: number;
  baseMs: number;
  signal: AbortSignal;
  onRetry?: (info: { attempt: number; delayMs: number; error: unknown }) => void;
};

export function backoffDelay(attempt: number, baseMs: number, jitter = Math.random()) {
  return Math.round(baseMs * 2 ** (attempt - 1) + jitter * baseMs * 0.3);
}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const id = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(id);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

export async function withRetry<T>(task: (attempt: number) => Promise<T>, { retries, baseMs, signal, onRetry }: RetryOptions): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await task(attempt);
    } catch (error) {
      if (signal.aborted || attempt > retries) throw error;
      const delayMs = backoffDelay(attempt, baseMs);
      onRetry?.({ attempt, delayMs, error });
      await sleep(delayMs, signal);
    }
  }
}
