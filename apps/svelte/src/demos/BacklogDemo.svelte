<script lang="ts">
  import { flip } from "svelte/animate";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade, fly } from "svelte/transition";
  import Button from "../lib/ui/Button.svelte";
  import { getHost } from "../lib/host.svelte";

  type Item = { id: number; title: string; impact: number; effort: number };

  const host = getHost();
  let nextId = 7;
  let items = $state<Item[]>([
    { id: 1, title: "Contrato de mensajes versionado", impact: 5, effort: 2 },
    { id: 2, title: "Presupuesto de bundle en CI", impact: 4, effort: 1 },
    { id: 3, title: "Pruebas E2E del handshake", impact: 4, effort: 3 },
    { id: 4, title: "Tokens de movimiento compartidos", impact: 3, effort: 1 },
    { id: 5, title: "Migrar formularios a esquema", impact: 3, effort: 4 },
    { id: 6, title: "Auditoría de contraste AA", impact: 5, effort: 2 },
  ]);
  let sortBy = $state<"score" | "impact" | "effort">("score");
  let draft = $state("");

  /** Puntuación derivada: impacto relativo al esfuerzo. Nunca se almacena. */
  const score = (i: Item) => Math.round((i.impact / i.effort) * 10) / 10;
  const sorted = $derived(
    [...items].sort((a, b) => (sortBy === "score" ? score(b) - score(a) : sortBy === "impact" ? b.impact - a.impact : a.effort - b.effort)),
  );

  // Duraciones a 0 si el usuario prefiere menos movimiento (las transiciones de Svelte son JS, no CSS).
  const d = $derived(prefersReducedMotion.current ? 0 : 1);

  function add(e: SubmitEvent) {
    e.preventDefault();
    const title = draft.trim();
    if (!title) return;
    items.push({ id: nextId++, title: title.slice(0, 60), impact: 3, effort: 2 });
    draft = "";
    host.reportInteraction("backlog-add");
  }

  const remove = (id: number) => (items = items.filter((i) => i.id !== id));
  const bump = (item: Item, delta: number) => (item.impact = Math.min(5, Math.max(1, item.impact + delta)));
</script>

<div class="grid gap-4">
  <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Ordenar por">
    <span class="text-sm text-muted-foreground">Ordenar por</span>
    {#each [["score", "Impacto/esfuerzo"], ["impact", "Impacto"], ["effort", "Menor esfuerzo"]] as const as [key, label] (key)}
      <button
        type="button"
        aria-pressed={sortBy === key}
        class="min-h-10 rounded-full border px-4 text-sm {sortBy === key ? 'border-[var(--color-brand-ink)] text-foreground' : 'border-border text-muted-foreground hover:bg-surface-2'}"
        onclick={() => (sortBy = key)}>{label}</button
      >
    {/each}
  </div>

  <ol class="grid gap-2" aria-label="Backlog priorizado">
    {#each sorted as item (item.id)}
      <li
        animate:flip={{ duration: 260 * d }}
        in:fly={{ y: -8, duration: 200 * d }}
        out:fade={{ duration: 150 * d }}
        class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md border border-border bg-surface px-3 py-2"
      >
        <div class="min-w-0">
          <p class="truncate text-sm font-medium text-foreground">{item.title}</p>
          <p class="text-xs text-muted-foreground">impacto {item.impact} · esfuerzo {item.effort} · puntuación <span class="font-mono">{score(item)}</span></p>
        </div>
        <div class="flex items-center gap-1">
          <button type="button" class="grid size-10 place-items-center rounded-md hover:bg-surface-2" aria-label="Subir impacto de {item.title}" onclick={() => bump(item, 1)}>＋</button>
          <button type="button" class="grid size-10 place-items-center rounded-md hover:bg-surface-2" aria-label="Bajar impacto de {item.title}" onclick={() => bump(item, -1)}>－</button>
          <button type="button" class="grid size-10 place-items-center rounded-md text-danger hover:bg-danger-surface" aria-label="Eliminar {item.title}" onclick={() => remove(item.id)}>✕</button>
        </div>
      </li>
    {/each}
  </ol>

  <form class="flex flex-wrap gap-2" onsubmit={add}>
    <label class="pf-sr-only" for="backlog-new">Nuevo elemento del backlog</label>
    <input id="backlog-new" bind:value={draft} maxlength="60" placeholder="Nuevo elemento…" class="min-h-10 min-w-0 flex-1 rounded-md border border-border-strong bg-surface px-3 text-sm" />
    <Button type="submit">Añadir</Button>
  </form>
</div>
