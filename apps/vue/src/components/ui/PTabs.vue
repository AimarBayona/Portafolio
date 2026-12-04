<script setup lang="ts" generic="T extends string">
import { ref, useId } from "vue";

/**
 * Pestañas accesibles genéricas en el tipo de valor. Cada panel es un slot con nombre
 * `panel-<id>`, de modo que el consumidor compone el contenido sin props de configuración.
 */
const props = defineProps<{ tabs: readonly { id: T; label: string }[]; label: string }>();
const active = defineModel<T>({ required: true });
const baseId = useId();
const list = ref<HTMLElement | null>(null);

function onKeydown(e: KeyboardEvent) {
  const i = props.tabs.findIndex((t) => t.id === active.value);
  const n = props.tabs.length;
  const next = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
  if (next < 0) return;
  e.preventDefault();
  active.value = props.tabs[next]!.id;
  list.value?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
}
</script>

<template>
  <div>
    <div ref="list" role="tablist" :aria-label="label" class="flex gap-1 overflow-x-auto border-b border-border pb-3" @keydown="onKeydown">
      <button
        v-for="t in tabs"
        :id="`${baseId}-tab-${t.id}`"
        :key="t.id"
        type="button"
        role="tab"
        :aria-selected="active === t.id"
        :aria-controls="`${baseId}-panel-${t.id}`"
        :tabindex="active === t.id ? 0 : -1"
        class="min-h-10 whitespace-nowrap rounded-full px-4 text-sm transition-colors duration-150"
        :class="active === t.id ? 'bg-surface-inverse text-inverse-foreground' : 'text-muted-foreground hover:bg-surface-2 hover:text-foreground'"
        @click="active = t.id"
      >
        {{ t.label }}
      </button>
    </div>
    <template v-for="t in tabs" :key="t.id">
      <div
        v-if="active === t.id"
        :id="`${baseId}-panel-${t.id}`"
        role="tabpanel"
        :aria-labelledby="`${baseId}-tab-${t.id}`"
        tabindex="0"
        class="pf-enter mt-6 outline-none"
      >
        <slot :name="`panel-${t.id}`" />
      </div>
    </template>
  </div>
</template>
