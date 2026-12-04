<script setup lang="ts">
/** Panel cargado de forma diferida (chunk propio). Datos sintéticos generados en la demo. */
const props = defineProps<{ seed: number; explode: boolean }>();

if (props.explode) throw new Error("Fallo simulado durante el render del panel");

const rng = (n: number) => ((Math.sin(props.seed * 97 + n * 13) + 1) / 2);
const metrics = [
  { label: "Peticiones/min", value: Math.round(200 + rng(1) * 800) },
  { label: "p95 (ms)", value: Math.round(80 + rng(2) * 220) },
  { label: "Errores 5xx", value: Math.round(rng(3) * 12) },
  { label: "Colas pendientes", value: Math.round(rng(4) * 40) },
];
</script>

<template>
  <div>
    <dl class="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <div v-for="m in metrics" :key="m.label" class="rounded-md border border-border bg-surface-2 p-3">
        <dt class="text-xs text-muted-foreground">{{ m.label }}</dt>
        <dd class="mt-1 font-mono text-xl font-semibold text-foreground tabular-nums">{{ m.value }}</dd>
      </div>
    </dl>
    <p class="mt-2 text-xs text-subtle-foreground">Datos sintéticos generados en el navegador (semilla {{ seed }}).</p>
  </div>
</template>
