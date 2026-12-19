<script setup lang="ts">
import PCard from "../components/ui/PCard.vue";

const TREE = `apps/vue/src
├── host/host.ts               # plugin: conexión con el host + provide/inject
├── composables/               # useSchemaForm, useLocalStorage
├── components/
│   ├── CaseStudy.vue          # plantilla de caso técnico (común a los 4 frameworks)
│   ├── SchemaField.vue        # campo genérico con defineModel
│   ├── ErrorBoundary.vue      # onErrorCaptured + slot de fallback
│   └── ui/                    # PButton, PCard, PTabs sobre design tokens
├── demos/                     # casos ejecutables (async, reactividad, formulario)
├── views/                     # Overview, Cases, Architecture
└── styles/app.css             # tokens + Tailwind v4 + marca del frame`;

const CARDS = [
  ["Host → App", "El plugin recibe NAVIGATE y THEME. La sección activa es un ref inyectado; el tema lo aplican los tokens vía data-theme."],
  ["App → Host", "Un watcher sobre la sección emite ROUTE; las demos emiten INTERACTION y app.config.errorHandler / ErrorBoundary emiten FRAME_ERROR."],
  ["Estado", "Sin Pinia (ADR-005): el estado es local o vive en composables. Pinia se justificaría con estado compartido entre vistas, que aquí no existe."],
] as const;
</script>

<template>
  <div class="grid gap-8">
    <header>
      <p class="pf-eyebrow">Arquitectura</p>
      <h1 class="mt-2 text-2xl font-semibold text-foreground sm:text-3xl">Estructura y flujo de datos</h1>
    </header>
    <pre class="pf-code">{{ TREE }}</pre>
    <div class="grid gap-4 md:grid-cols-3" data-tour="flow">
      <PCard v-for="[t, d] in CARDS" :key="t">
        <h2 class="font-semibold text-foreground">{{ t }}</h2>
        <p class="mt-2 text-sm text-muted-foreground">{{ d }}</p>
      </PCard>
    </div>
  </div>
</template>
