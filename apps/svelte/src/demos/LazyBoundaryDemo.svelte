<script lang="ts">
  import Button from "../lib/ui/Button.svelte";
  import { getHost } from "../lib/host.svelte";

  type Mode = "ok" | "load-error" | "render-error";
  const host = getHost();

  let attempt = $state(0);
  let mode = $state<Mode>("ok");
  // La promesa del chunk se crea en el evento; {#await} gestiona carga, éxito y fallo.
  let chunk = $state<Promise<typeof import("./Sparkline.svelte")> | null>(null);

  const values = $derived(Array.from({ length: 24 }, (_, i) => Math.round(50 + Math.sin((i + attempt) / 2.5) * 30 + ((i * 13) % 9))));

  async function loadChunk(fail: boolean) {
    await new Promise((r) => setTimeout(r, 600));
    if (fail) throw new Error("No se pudo descargar el chunk del gráfico (simulado)");
    return import("./Sparkline.svelte");
  }

  function load(next: Mode) {
    mode = next;
    attempt += 1;
    chunk = loadChunk(next === "load-error");
    host.reportInteraction("lazy-chart-load", next);
  }

  function onerror(error: unknown) {
    host.reportError(error);
  }
</script>

<div class="grid gap-4">
  <div class="flex flex-wrap gap-2">
    <Button onclick={() => load("ok")}>Cargar gráfico</Button>
    <Button variant="outline" onclick={() => load("load-error")}>Simular fallo de carga</Button>
    <Button variant="danger" onclick={() => load("render-error")}>Simular fallo de render</Button>
  </div>

  <div class="min-h-28" aria-live="polite">
    {#if !chunk}
      <p class="text-sm text-muted-foreground">El gráfico no forma parte del bundle inicial: se descarga al pulsar «Cargar gráfico».</p>
    {:else}
      {#key attempt}
        {#await chunk}
          <div class="pf-skeleton h-24" role="status" aria-label="Cargando gráfico"></div>
        {:then { default: Sparkline }}
          <!-- El boundary vive dentro de {:then}: un boundary externo no captura el render que ocurre al resolver la promesa. -->
          <svelte:boundary {onerror}>
            <Sparkline {values} explode={mode === "render-error"} label="Latencia sintética (ms)" />
            {#snippet failed(error, reset)}
              {@render failure(error, () => {
                reset();
                load("ok");
              })}
            {/snippet}
          </svelte:boundary>
        {:catch error}
          {@render failure(error, () => load("ok"))}
        {/await}
      {/key}
    {/if}
  </div>
</div>

{#snippet failure(error: unknown, retry: () => void)}
  <div class="rounded-md border border-danger/40 bg-danger-surface p-4" role="alert">
    <p class="font-medium text-danger">El gráfico falló de forma aislada.</p>
    <p class="mt-1 text-sm text-foreground">{error instanceof Error ? error.message : String(error)}</p>
    <p class="mt-1 text-xs text-muted-foreground">Los fallos de render los captura svelte:boundary y se notifican al host (FRAME_ERROR).</p>
    <div class="mt-3"><Button variant="outline" onclick={retry}>Reintentar</Button></div>
  </div>
{/snippet}
