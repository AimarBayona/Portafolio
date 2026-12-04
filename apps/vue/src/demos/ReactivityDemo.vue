<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, triggerRef, type Ref } from "vue";
import PButton from "../components/ui/PButton.vue";
import { useHost } from "../host/host";

type Row = { id: number; region: string; amount: number; tags: string[] };
type Strategy = "deep" | "shallow";

const SIZE = 20_000;
const REGIONS = ["Andina", "Caribe", "Pacífico", "Orinoquía"] as const;

function makeRows(): Row[] {
  return Array.from({ length: SIZE }, (_, i) => ({ id: i, region: REGIONS[i % REGIONS.length]!, amount: (i * 37) % 1000, tags: [`t${i % 7}`] }));
}

const { reportInteraction } = useHost();
const strategy = ref<Strategy>("shallow");
const timings = ref<{ strategy: Strategy; build: number; update: number }[]>([]);
const running = ref(false);

/** El dataset activo: ref profundo (proxy por objeto) o shallowRef (sólo la referencia es reactiva). */
let data: Ref<Row[]> = shallowRef(makeRows());

/** Resumen derivado: computed cachea y sólo recalcula cuando cambia `data`. */
const version = ref(0);
let evaluations = 0;
const evaluationCount = ref(0);
const totals = computed(() => {
  void version.value; // dependencia explícita para reconstrucciones del dataset
  evaluations += 1;
  const out: Record<string, number> = {};
  for (const r of data.value) out[r.region] = (out[r.region] ?? 0) + r.amount;
  return out;
});

async function run() {
  running.value = true;
  await nextTick();
  const t0 = performance.now();
  data = strategy.value === "deep" ? ref(makeRows()) : shallowRef(makeRows());
  // Acceder a todas las filas fuerza la creación de proxies en el modo profundo.
  for (const r of data.value) void r.tags[0];
  const t1 = performance.now();
  if (strategy.value === "deep") {
    for (const r of data.value) r.amount += 1;
  } else {
    for (const r of data.value) r.amount += 1;
    triggerRef(data);
  }
  version.value += 1;
  void totals.value;
  await nextTick();
  const t2 = performance.now();
  evaluationCount.value = evaluations;
  timings.value = [{ strategy: strategy.value, build: t1 - t0, update: t2 - t1 }, ...timings.value].slice(0, 6);
  running.value = false;
  reportInteraction("reactivity-benchmark", strategy.value);
}

onMounted(() => (evaluationCount.value = evaluations));
const fmt = (n: number) => `${n.toFixed(1)} ms`;
const rows = computed(() => Object.entries(totals.value));
</script>

<template>
  <div class="grid gap-5">
    <fieldset class="flex flex-wrap items-center gap-3">
      <legend class="pf-sr-only">Estrategia de reactividad</legend>
      <label v-for="s in (['shallow', 'deep'] as const)" :key="s" class="flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm" :class="strategy === s ? 'border-[var(--color-brand-ink)] text-foreground' : 'border-border text-muted-foreground'">
        <input v-model="strategy" type="radio" name="strategy" :value="s" class="accent-[var(--color-brand-ink)]" />
        {{ s === "shallow" ? "shallowRef + triggerRef" : "ref profundo" }}
      </label>
      <PButton :disabled="running" @click="run">{{ running ? "Midiendo…" : `Medir con ${SIZE.toLocaleString("es-CO")} filas` }}</PButton>
    </fieldset>

    <div class="grid gap-4 md:grid-cols-2">
      <div>
        <p class="pf-eyebrow">Mediciones en este navegador</p>
        <div class="mt-2 overflow-x-auto">
          <table class="w-full text-left text-sm">
            <caption class="pf-sr-only">Tiempos de construcción y actualización por estrategia</caption>
            <thead class="text-xs text-muted-foreground">
              <tr><th scope="col" class="py-2 pr-3 font-medium">Estrategia</th><th scope="col" class="py-2 pr-3 font-medium">Construir + leer</th><th scope="col" class="py-2 font-medium">Mutar + recalcular</th></tr>
            </thead>
            <tbody>
              <tr v-if="!timings.length"><td colspan="3" class="py-3 text-muted-foreground">Ejecuta la medición para ver resultados reales.</td></tr>
              <tr v-for="(t, i) in timings" :key="i" class="border-t border-border">
                <td class="py-2 pr-3">{{ t.strategy === "shallow" ? "shallowRef" : "ref" }}</td>
                <td class="py-2 pr-3 font-mono tabular-nums">{{ fmt(t.build) }}</td>
                <td class="py-2 font-mono tabular-nums">{{ fmt(t.update) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div>
        <p class="pf-eyebrow">Total por región (computed)</p>
        <ul class="mt-2 grid grid-cols-2 gap-2">
          <li v-for="[region, total] in rows" :key="region" class="rounded-md border border-border bg-surface-2 p-3">
            <span class="block text-xs text-muted-foreground">{{ region }}</span>
            <span class="font-mono font-semibold tabular-nums">{{ total.toLocaleString("es-CO") }}</span>
          </li>
        </ul>
        <p class="mt-2 text-xs text-muted-foreground">Evaluaciones del computed: {{ evaluationCount }} (sólo cuando cambian sus dependencias, no en cada render).</p>
      </div>
    </div>
  </div>
</template>
