<script setup lang="ts">
import PButton from "../components/ui/PButton.vue";
import PCard from "../components/ui/PCard.vue";
import { useHost } from "../host/host";

const { section } = useHost();

const CONCEPTS = [
  ["Composition API + script setup", "Toda la app usa <script setup> con TypeScript estricto"],
  ["Composables", "useSchemaForm, useLocalStorage, useHost: lógica reutilizable sin mixins"],
  ["Sistema de reactividad", "ref vs shallowRef + triggerRef medido en el navegador"],
  ["Computed", "Visibilidad, errores y payload del formulario son derivados"],
  ["Watchers", "Autoguardado con debounce y reporte de ruta al host"],
  ["Slots y composición", "CaseStudy, PTabs (slots con nombre) y ErrorBoundary (slot con props)"],
  ["Componentes asíncronos", "defineAsyncComponent con estados de carga y error"],
  ["Plugin + provide/inject", "La conexión con el host se instala como plugin"],
] as const;
</script>

<template>
  <div class="grid gap-10">
    <header>
      <p class="pf-eyebrow">Vue 3 · Laboratorio</p>
      <h1 class="mt-3 text-3xl font-semibold leading-tight text-foreground sm:text-4xl">Reactive Engineering</h1>
      <p class="mt-4 max-w-2xl text-lg text-muted-foreground">
        Estado derivado en lugar de estado sincronizado: formularios dirigidos por esquema, composables reutilizables y decisiones de reactividad
        medidas, no supuestas.
      </p>
      <div class="mt-6 flex flex-wrap gap-2">
        <PButton @click="section = 'cases'">Ver casos técnicos</PButton>
        <PButton variant="outline" @click="section = 'architecture'">Arquitectura de la app</PButton>
      </div>
    </header>
    <section aria-labelledby="concepts">
      <h2 id="concepts" class="pf-eyebrow">Qué demuestra</h2>
      <ul class="mt-3 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
        <li v-for="[title, how] in CONCEPTS" :key="title" class="bg-surface p-4">
          <p class="font-medium text-foreground">{{ title }}</p>
          <p class="mt-1 text-sm text-muted-foreground">{{ how }}</p>
        </li>
      </ul>
    </section>
    <PCard>
      <p class="pf-eyebrow">Nota de integridad</p>
      <p class="mt-2 text-sm text-foreground">
        Vue no figura como tecnología de la trayectoria profesional documentada en el CV. Este laboratorio es una demostración técnica propia y
        se presenta como tal.
      </p>
    </PCard>
  </div>
</template>
