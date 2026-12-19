<script setup lang="ts">
import { defineAsyncComponent, type Component } from "vue";
import { SECTIONS, useHost, type SectionId } from "./host/host";
import OverviewView from "./views/OverviewView.vue";
import { useLabGuide } from "./host/guide";

const { section, embedded } = useHost();
// Recorridos guiados del laboratorio (kit compartido, carga diferida).
useLabGuide(section, embedded);

// La landing va en el bundle inicial; el resto de vistas se cargan bajo demanda.
const VIEWS: Record<SectionId, Component> = {
  overview: OverviewView,
  cases: defineAsyncComponent(() => import("./views/CasesView.vue")),
  architecture: defineAsyncComponent(() => import("./views/ArchitectureView.vue")),
};
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
    <!-- En modo standalone la app muestra su propia navegación; embebida, la gestiona el host. -->
    <nav v-if="!embedded" aria-label="Secciones" class="mb-8 flex gap-1 overflow-x-auto border-b border-border pb-3">
      <button
        v-for="s in SECTIONS"
        :key="s.id"
        type="button"
        :aria-current="section === s.id ? 'page' : undefined"
        class="min-h-10 whitespace-nowrap rounded-full px-4 text-sm"
        :class="section === s.id ? 'bg-surface-inverse text-inverse-foreground' : 'text-muted-foreground hover:bg-surface-2'"
        @click="section = s.id"
      >
        {{ s.label }}
      </button>
    </nav>
    <main :key="section" class="pf-enter">
      <component :is="VIEWS[section]" />
    </main>
  </div>
</template>
