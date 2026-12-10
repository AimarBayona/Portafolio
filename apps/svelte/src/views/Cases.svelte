<script lang="ts">
  import CaseStudy, { type CaseInfo } from "../lib/CaseStudy.svelte";
  import Tabs from "../lib/ui/Tabs.svelte";
  import BacklogDemo from "../demos/BacklogDemo.svelte";
  import LazyBoundaryDemo from "../demos/LazyBoundaryDemo.svelte";
  import VirtualList from "../demos/VirtualList.svelte";

  const tabs = [
    { id: "virtual", label: "Lista virtualizada" },
    { id: "motion", label: "Transiciones con propósito" },
    { id: "lazy", label: "Carga diferida y errores" },
  ] as const;
  let active = $state<(typeof tabs)[number]["id"]>("virtual");

  const CASES: Record<(typeof tabs)[number]["id"], { title: string; info: CaseInfo; code: string }> = {
    virtual: {
      title: "Lista virtualizada",
      info: {
        problem: "Renderizar miles de filas crea miles de nodos: memoria, layout y scroll se degradan, sobre todo en móviles modestos.",
        context: "Listados operativos extensos (registros, eventos, compilaciones) con búsqueda y filtros en el cliente.",
        constraints: ["Sin dependencias", "Filtro instantáneo", "Alto de contenedor variable según breakpoint"],
        decision: "Ventana virtual con $derived para el rango visible, $state.raw para los datos y $effect + ResizeObserver para medir el contenedor.",
        advantages: ["DOM acotado (decenas de nodos) para 10 000 filas", "Derivados sin recalcular a mano", "Limpieza del observer garantizada"],
        limitations: ["Altura de fila fija", "Buscar con Ctrl+F del navegador no encuentra filas fuera de la ventana", "Lectores de pantalla ven sólo las filas montadas (se anuncian posición y tamaño)"],
        alternatives: ["Paginación: más simple, peor exploración", "content-visibility: auto: ayuda, pero mantiene todos los nodos"],
      },
      code: `const builds = $state.raw(makeBuilds(10_000));
const filtered = $derived.by(() => builds.filter(match));
const start = $derived(Math.max(0, Math.floor(scrollTop / ROW) - OVERSCAN));
const end   = $derived(Math.min(filtered.length, Math.ceil((scrollTop + viewport) / ROW) + OVERSCAN));
const visible = $derived(filtered.slice(start, end));`,
    },
    motion: {
      title: "Transiciones con propósito",
      info: {
        problem: "Al reordenar una lista, los elementos «saltan» y el usuario pierde la referencia de qué cambió.",
        context: "Backlogs, tableros y rankings que se reordenan por criterios del usuario.",
        constraints: ["Animar sólo transform/opacity", "Respetar prefers-reduced-motion", "La puntuación no se almacena: se deriva"],
        decision: "animate:flip para el reordenamiento, in/out para altas y bajas, y duraciones multiplicadas por prefersReducedMotion.",
        advantages: ["Continuidad visual del cambio", "Sin librería de animación", "Accesible por defecto"],
        limitations: ["FLIP requiere bloques con clave estable", "Las transiciones de Svelte se ejecutan en JS (no las desactiva el CSS global)"],
        alternatives: ["View Transitions API: soporte aún desigual dentro de iframes", "Sin animación: correcto, pero con menos contexto"],
      },
      code: `{#each sorted as item (item.id)}
  <li animate:flip={{ duration: 260 * d }}
      in:fly={{ y: -8, duration: 200 * d }}
      out:fade={{ duration: 150 * d }}>…</li>
{/each}
// d = prefersReducedMotion.current ? 0 : 1`,
    },
    lazy: {
      title: "Carga diferida y errores",
      info: {
        problem: "Un componente pesado no debe penalizar el arranque ni, si falla, tumbar la vista.",
        context: "Gráficos o widgets secundarios dentro de una pantalla de consulta.",
        constraints: ["Estado de carga explícito", "Fallos de red y de render tratados", "Reintento sin recargar"],
        decision: "{#await import()} para el chunk y <svelte:boundary> con snippet failed que reporta al host.",
        advantages: ["Chunk separado en el build", "Fallo aislado y recuperable", "Errores visibles en el bus del host"],
        limitations: [
          "svelte:boundary no captura errores de manejadores de eventos ni de código asíncrono fuera del render",
          "Un boundary que envuelve el {#await} no captura el render posterior a la resolución: debe ir dentro de {:then} (verificado con E2E)",
        ],
        alternatives: ["Import estático: más simple, mayor bundle inicial", "try/catch manual: no cubre errores de render"],
      },
      code: `{#await import("./Sparkline.svelte")}
  <Skeleton />
{:then { default: Sparkline }}
  <svelte:boundary onerror={(e) => host.reportError(e)}>
    <Sparkline {values} />
    {#snippet failed(error, reset)} … {/snippet}
  </svelte:boundary>
{:catch error} …{/await}`,
    },
  };
</script>

<div class="grid gap-8">
  <header>
    <p class="pf-eyebrow">Casos técnicos</p>
    <h1 class="mt-2 text-2xl font-semibold text-foreground sm:text-3xl">Tres decisiones, tres demostraciones</h1>
  </header>
  <Tabs {tabs} bind:active label="Casos técnicos de Svelte">
    {#snippet panel(id)}
      {@const c = CASES[id]}
      <CaseStudy title={c.title} info={c.info} code={c.code}>
        {#snippet demo()}
          {#if id === "virtual"}<VirtualList />{:else if id === "motion"}<BacklogDemo />{:else}<LazyBoundaryDemo />{/if}
        {/snippet}
      </CaseStudy>
    {/snippet}
  </Tabs>
</div>
