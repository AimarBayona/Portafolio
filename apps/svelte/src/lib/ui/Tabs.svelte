<script lang="ts" generics="T extends string">
  import type { Snippet } from "svelte";

  /**
   * Pestañas accesibles. El contenido llega como un snippet que recibe el id activo,
   * así el consumidor decide qué renderizar sin registrar paneles.
   */
  let { tabs, label, active = $bindable(), panel }: { tabs: readonly { id: T; label: string }[]; label: string; active: T; panel: Snippet<[T]> } = $props();

  const baseId = $props.id();
  let list: HTMLElement | undefined = $state();

  function onkeydown(e: KeyboardEvent) {
    const i = tabs.findIndex((t) => t.id === active);
    const n = tabs.length;
    const next = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    active = tabs[next]!.id;
    list?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }
</script>

<div>
  <div bind:this={list} role="tablist" aria-label={label} tabindex="-1" class="flex gap-1 overflow-x-auto border-b border-border pb-3" {onkeydown}>
    {#each tabs as t (t.id)}
      <button
        id="{baseId}-tab-{t.id}"
        type="button"
        role="tab"
        aria-selected={active === t.id}
        aria-controls="{baseId}-panel"
        tabindex={active === t.id ? 0 : -1}
        class="min-h-10 whitespace-nowrap rounded-full px-4 text-sm transition-colors duration-150 {active === t.id
          ? 'bg-surface-inverse text-inverse-foreground'
          : 'text-muted-foreground hover:bg-surface-2 hover:text-foreground'}"
        onclick={() => (active = t.id)}
      >
        {t.label}
      </button>
    {/each}
  </div>
  {#key active}
    <div id="{baseId}-panel" role="tabpanel" aria-labelledby="{baseId}-tab-{active}" tabindex="0" class="pf-enter mt-6 outline-none">
      {@render panel(active)}
    </div>
  {/key}
</div>
