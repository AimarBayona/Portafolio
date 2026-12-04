<script lang="ts">
  import Button from "../lib/ui/Button.svelte";
  import Card from "../lib/ui/Card.svelte";
  import { getHost } from "../lib/host.svelte";

  const host = getHost();

  const CONCEPTS = [
    ["Runes: $state, $derived, $effect", "Estado, derivados y efectos con limpieza explícita"],
    ["$state.raw", "Colecciones grandes inmutables sin proxys profundos"],
    ["Snippets", "Composición sin slots: CaseStudy, Tabs y estados de error"],
    ["Clases reactivas", "HostState: estado del host en una clase con campos $state"],
    ["Virtualización", "10 000 filas con decenas de nodos en el DOM"],
    ["Transitions + animate:flip", "Reordenamiento animado que respeta prefers-reduced-motion"],
    ["svelte:boundary + {#await}", "Carga diferida de chunks y fallos aislados"],
    ["Bundle optimization", "Sin runtime de framework pesado; demos secundarias en chunks propios"],
  ] as const;
</script>

<div class="grid gap-10">
  <header>
    <p class="pf-eyebrow">Svelte 5 · Laboratorio</p>
    <h1 class="mt-3 text-3xl font-semibold leading-tight text-foreground sm:text-4xl">Lightweight Engineering</h1>
    <p class="mt-4 max-w-2xl text-lg text-muted-foreground">
      Hacer menos trabajo en lugar de hacerlo más rápido: reactividad compilada, DOM mínimo y código que sólo se descarga cuando se necesita.
    </p>
    <div class="mt-6 flex flex-wrap gap-2">
      <Button onclick={() => (host.section = "cases")}>Ver casos técnicos</Button>
      <Button variant="outline" onclick={() => (host.section = "architecture")}>Arquitectura de la app</Button>
    </div>
  </header>
  <section aria-labelledby="concepts">
    <h2 id="concepts" class="pf-eyebrow">Qué demuestra</h2>
    <ul class="mt-3 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
      {#each CONCEPTS as [title, how] (title)}
        <li class="bg-surface p-4">
          <p class="font-medium text-foreground">{title}</p>
          <p class="mt-1 text-sm text-muted-foreground">{how}</p>
        </li>
      {/each}
    </ul>
  </section>
  <Card>
    <p class="pf-eyebrow">Nota de integridad</p>
    <p class="mt-2 text-sm text-foreground">
      Svelte no figura como tecnología de la trayectoria profesional documentada en el CV. Este laboratorio es una demostración técnica propia y
      se presenta como tal.
    </p>
  </Card>
</div>
