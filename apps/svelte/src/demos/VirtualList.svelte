<script lang="ts" module>
  export type Build = { id: number; code: string; project: string; status: "en cola" | "completada" | "fallida"; seconds: number };

  /** Proyectos ficticios con nombre de constelación: no corresponden a ningún sistema, empresa ni cliente. */
  const PROJECTS = ["Andrómeda", "Boötes", "Casiopea", "Draco", "Lyra", "Orión"] as const;
  const STATUS = ["en cola", "completada", "fallida"] as const;

  /** Datos sintéticos deterministas: generados en el navegador, no provienen de ningún sistema real. */
  export function makeBuilds(n: number): Build[] {
    return Array.from({ length: n }, (_, i) => ({
      id: i,
      code: `BLD-${String(i + 1).padStart(5, "0")}`,
      project: PROJECTS[(i * 7) % PROJECTS.length]!,
      status: STATUS[(i * 11) % STATUS.length]!,
      seconds: ((i * 7919) % 540) + 20,
    }));
  }
</script>

<script lang="ts">
  import { getHost } from "../lib/host.svelte";

  const ROW = 44;
  const OVERSCAN = 6;
  const host = getHost();

  // Datos inmutables: $state.raw evita proxys profundos sobre 10 000 objetos.
  const builds = $state.raw(makeBuilds(10_000));
  let query = $state("");
  let status = $state<"todas" | Build["status"]>("todas");
  let scrollTop = $state(0);
  let viewport = $state(420);
  let scroller: HTMLDivElement | undefined = $state();

  const filtered = $derived.by(() => {
    const q = query.trim().toLowerCase();
    return builds.filter((o) => (status === "todas" || o.status === status) && (!q || o.code.toLowerCase().includes(q) || o.project.toLowerCase().includes(q)));
  });
  const start = $derived(Math.max(0, Math.floor(scrollTop / ROW) - OVERSCAN));
  const end = $derived(Math.min(filtered.length, Math.ceil((scrollTop + viewport) / ROW) + OVERSCAN));
  const visible = $derived(filtered.slice(start, end));
  const total = $derived(filtered.reduce((acc, o) => acc + o.seconds, 0));

  // $effect con limpieza: mide el alto real del contenedor (cambia con el breakpoint).
  $effect(() => {
    if (!scroller) return;
    const ro = new ResizeObserver(([entry]) => (viewport = entry?.contentRect.height ?? viewport));
    ro.observe(scroller);
    return () => ro.disconnect();
  });

  // Al cambiar el filtro, volver arriba (dependencias leídas explícitamente).
  $effect(() => {
    void query;
    void status;
    if (scroller) scroller.scrollTop = 0;
    scrollTop = 0;
  });

  let reported = false;
  function onscroll(e: Event) {
    scrollTop = (e.currentTarget as HTMLDivElement).scrollTop;
    if (!reported && scrollTop > ROW * 50) {
      reported = true;
      host.reportInteraction("virtual-list-scroll", `${filtered.length} filas`);
    }
  }

  const duration = (s: number) => `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`;
  const hours = (s: number) => `${Math.round(s / 3600).toLocaleString("es-CO")} h`;
  const tone: Record<Build["status"], string> = {
    "en cola": "bg-warning-surface text-warning",
    completada: "bg-success-surface text-success",
    fallida: "bg-danger-surface text-danger",
  };
</script>

<div class="grid gap-4">
  <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
    <label class="grid gap-1.5 text-sm font-medium">
      Buscar por código o proyecto
      <input bind:value={query} type="search" placeholder="BLD-00042, Lyra…" class="min-h-11 w-full rounded-md border border-border-strong bg-surface px-3 font-normal" />
    </label>
    <label class="grid gap-1.5 text-sm font-medium">
      Estado
      <select bind:value={status} class="min-h-11 rounded-md border border-border-strong bg-surface px-3 font-normal">
        <option value="todas">Todas</option>
        <option value="en cola">En cola</option>
        <option value="completada">Completada</option>
        <option value="fallida">Fallida</option>
      </select>
    </label>
  </div>

  <p class="text-sm text-muted-foreground" aria-live="polite">
    <strong class="text-foreground">{filtered.length.toLocaleString("es-CO")}</strong> de {builds.length.toLocaleString("es-CO")} compilaciones ·
    tiempo acumulado {hours(total)} · nodos en el DOM: <span data-testid="dom-rows" class="font-mono">{visible.length}</span>
  </p>

  <!-- Región desplazable enfocable: requisito WCAG (scrollable-region-focusable) para usarla con teclado. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    bind:this={scroller}
    {onscroll}
    class="h-[420px] overflow-auto rounded-md border border-border"
    role="region"
    aria-label="Lista virtualizada de compilaciones"
    tabindex="0"
  >
    {#if filtered.length === 0}
      <p class="p-6 text-sm text-muted-foreground">Sin resultados para el filtro actual.</p>
    {:else}
      <ul style="height: {filtered.length * ROW}px; position: relative;">
        {#each visible as o, i (o.id)}
          <li
            class="absolute inset-x-0 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-3 text-sm sm:grid-cols-[7rem_minmax(0,1fr)_6rem_8rem]"
            style="height: {ROW}px; transform: translateY({(start + i) * ROW}px);"
            aria-setsize={filtered.length}
            aria-posinset={start + i + 1}
          >
            <span class="font-mono text-xs">{o.code}</span>
            <span class="hidden truncate sm:block">{o.project}</span>
            <span class="justify-self-start rounded-full px-2 py-0.5 text-xs {tone[o.status]}">{o.status}</span>
            <span class="hidden text-right font-mono tabular-nums sm:block">{duration(o.seconds)}</span>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</div>
