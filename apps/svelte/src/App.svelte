<script lang="ts">
  import { onDestroy } from "svelte";
  import { HostState, SECTIONS, setHost } from "./lib/host.svelte";
  import Overview from "./views/Overview.svelte";
  import { useLabGuide } from "./lib/guide.svelte";

  const host = setHost(new HostState());
  onDestroy(() => host.disconnect());
  // Recorridos guiados del laboratorio (kit compartido, carga diferida).
  useLabGuide(host);

  // La landing va en el bundle inicial; el resto de vistas se cargan bajo demanda.
  const lazyViews = {
    cases: () => import("./views/Cases.svelte"),
    architecture: () => import("./views/Architecture.svelte"),
  };
</script>

<div class="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
  <!-- En modo standalone la app muestra su propia navegación; embebida, la gestiona el host. -->
  {#if !host.embedded}
    <nav aria-label="Secciones" class="mb-8 flex gap-1 overflow-x-auto border-b border-border pb-3">
      {#each SECTIONS as s (s.id)}
        <button
          type="button"
          aria-current={host.section === s.id ? "page" : undefined}
          class="min-h-10 whitespace-nowrap rounded-full px-4 text-sm {host.section === s.id
            ? 'bg-surface-inverse text-inverse-foreground'
            : 'text-muted-foreground hover:bg-surface-2'}"
          onclick={() => (host.section = s.id)}>{s.label}</button
        >
      {/each}
    </nav>
  {/if}
  {#key host.section}
    <main class="pf-enter">
      {#if host.section === "overview"}
        <Overview />
      {:else}
        {#await lazyViews[host.section]()}
          <div class="grid gap-3" role="status" aria-label="Cargando sección">
            <div class="pf-skeleton h-8 w-1/3"></div>
            <div class="pf-skeleton h-40"></div>
          </div>
        {:then { default: View }}
          <View />
        {/await}
      {/if}
    </main>
  {/key}
</div>
