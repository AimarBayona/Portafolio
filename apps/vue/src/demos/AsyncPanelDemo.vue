<script setup lang="ts">
import { defineAsyncComponent, h, ref, shallowRef } from "vue";
import ErrorBoundary from "../components/ErrorBoundary.vue";
import PButton from "../components/ui/PButton.vue";
import { useHost } from "../host/host";

type Mode = "ok" | "load-error" | "render-error";

const { reportInteraction, reportError } = useHost();
const mode = ref<Mode>("ok");
const attempt = ref(0);

const Loading = () =>
  h("div", { class: "grid grid-cols-2 gap-2 sm:grid-cols-4", role: "status", "aria-label": "Cargando panel" }, [0, 1, 2, 3].map((i) => h("div", { key: i, class: "pf-skeleton h-16" })));

/**
 * Se crea un componente asíncrono por intento: defineAsyncComponent memoriza la carga
 * exitosa, así que reintentar tras un fallo requiere una nueva definición.
 */
function createPanel(failLoad: boolean) {
  return defineAsyncComponent({
    loader: async () => {
      await new Promise((r) => setTimeout(r, 700));
      if (failLoad) throw new Error("No se pudo descargar el chunk del panel (simulado)");
      return import("./MetricsPanel.vue");
    },
    loadingComponent: Loading,
    delay: 0,
    timeout: 8000,
    // Sin reintento automático: el fallo llega al ErrorBoundary, que ofrece reintento manual.
    onError: (_err, _retry, fail) => fail(),
  });
}

const Panel = shallowRef<ReturnType<typeof createPanel> | null>(null);

function load(next: Mode) {
  mode.value = next;
  attempt.value += 1;
  Panel.value = createPanel(next === "load-error");
  reportInteraction("async-panel-load", next);
}

function onBoundaryError(err: unknown) {
  reportError(err);
}
</script>

<template>
  <div class="grid gap-4">
    <div class="flex flex-wrap gap-2">
      <PButton @click="load('ok')">Cargar panel</PButton>
      <PButton variant="outline" @click="load('load-error')">Simular fallo de carga</PButton>
      <PButton variant="danger" @click="load('render-error')">Simular fallo de render</PButton>
    </div>
    <div class="min-h-24" aria-live="polite">
      <p v-if="!Panel" class="text-sm text-muted-foreground">El panel no forma parte del bundle inicial: se descarga al pulsar «Cargar panel».</p>
      <ErrorBoundary v-else :key="attempt" @error="onBoundaryError">
        <component :is="Panel" :seed="attempt" :explode="mode === 'render-error'" />
        <template #fallback="{ error, reset }">
          <div class="rounded-md border border-danger/40 bg-danger-surface p-4" role="alert">
            <p class="font-medium text-danger">El panel falló de forma aislada.</p>
            <p class="mt-1 text-sm text-foreground">{{ error.message }}</p>
            <p class="mt-1 text-xs text-muted-foreground">El error se notificó al host (FRAME_ERROR); el resto de la página sigue operativa.</p>
            <div class="mt-3">
              <PButton variant="outline" @click="() => { reset(); load('ok'); }">Reintentar</PButton>
            </div>
          </div>
        </template>
      </ErrorBoundary>
    </div>
  </div>
</template>
