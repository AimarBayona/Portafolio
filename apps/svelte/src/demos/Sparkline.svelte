<script lang="ts">
  /** Gráfico SVG sin dependencias, cargado bajo demanda. Datos sintéticos. */
  let { values, explode = false, label }: { values: number[]; explode?: boolean; label: string } = $props();

  // Intencional: el fallo simulado ocurre una sola vez, al inicializar el componente.
  // svelte-ignore state_referenced_locally
  if (explode) throw new Error("Fallo simulado al inicializar el gráfico");

  const W = 320;
  const H = 96;
  const max = $derived(Math.max(...values));
  const min = $derived(Math.min(...values));
  const points = $derived(
    values.map((v, i) => `${(i / (values.length - 1)) * W},${H - ((v - min) / (max - min || 1)) * (H - 8) - 4}`).join(" "),
  );
  const last = $derived(values.at(-1) ?? 0);
</script>

<figure class="grid gap-2">
  <svg viewBox="0 0 {W} {H}" class="h-24 w-full" role="img" aria-label="{label}: mínimo {min}, máximo {max}, último {last}">
    <polyline points={points} fill="none" stroke="var(--color-brand-ink)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" />
  </svg>
  <figcaption class="flex justify-between text-xs text-muted-foreground">
    <span>{label}</span><span class="font-mono tabular-nums">mín {min} · máx {max} · último {last}</span>
  </figcaption>
</figure>
