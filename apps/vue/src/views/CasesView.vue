<script setup lang="ts">
import { defineAsyncComponent, ref } from "vue";
import CaseStudy, { type CaseInfo } from "../components/CaseStudy.vue";
import PTabs from "../components/ui/PTabs.vue";
import SchemaFormDemo from "../demos/SchemaFormDemo.vue";

// Las demos secundarias se cargan al abrir su pestaña.
const AsyncPanelDemo = defineAsyncComponent(() => import("../demos/AsyncPanelDemo.vue"));
const ReactivityDemo = defineAsyncComponent(() => import("../demos/ReactivityDemo.vue"));

const tabs = [
  { id: "form", label: "Formulario por esquema" },
  { id: "async", label: "Componentes asíncronos" },
  { id: "reactivity", label: "Reactividad medida" },
] as const;
type TabId = (typeof tabs)[number]["id"];
const active = ref<TabId>("form");

const formInfo: CaseInfo = {
  problem: "Los formularios con reglas condicionales acumulan watchers y flags que se desincronizan.",
  context: "Formularios de alta o solicitud cuya estructura cambia según el tipo de trámite.",
  constraints: ["Añadir campos sin tocar plantillas", "Validación accesible (aria-invalid, mensajes asociados)", "No perder el borrador al recargar"],
  decision: "Esquema declarativo + composable useSchemaForm donde visibilidad, errores y payload son computed; persistencia en un composable aparte.",
  advantages: ["Una sola fuente de verdad (modelo + esquema)", "Campos condicionales sin lógica imperativa", "Composables testeables de forma aislada"],
  limitations: ["Validaciones cruzadas complejas requieren extender el esquema", "El esquema no sustituye a la validación en servidor"],
  alternatives: ["Librería de formularios (VeeValidate): más dependencia para este alcance", "Watchers manuales por campo: frágil"],
};

const asyncInfo: CaseInfo = {
  problem: "Paneles pesados que pocos usuarios abren inflan el bundle inicial, y su fallo no debe romper la vista.",
  context: "Vistas de detalle o monitoreo dentro de una aplicación más amplia.",
  constraints: ["Estado de carga visible", "Recuperación sin recargar", "Errores trazables en el host"],
  decision: "defineAsyncComponent con loadingComponent y timeout, más un ErrorBoundary basado en onErrorCaptured que reporta FRAME_ERROR.",
  advantages: ["Chunk separado en el build", "Fallo de carga y de render tratados igual", "Reintento creando una nueva definición"],
  limitations: ["onErrorCaptured no captura errores de manejadores asíncronos propios", "<Suspense> sigue siendo experimental en Vue, por eso no se usa"],
  alternatives: ["<Suspense> con async setup: API experimental", "Carga eager: penaliza el arranque"],
};

const reactivityInfo: CaseInfo = {
  problem: "La reactividad profunda crea un proxy por objeto; con colecciones grandes de sólo lectura es coste sin beneficio.",
  context: "Tablas o reportes con decenas de miles de registros que se reemplazan en bloque.",
  constraints: ["Mantener el estado derivado (computed) correcto", "Decidir con mediciones, no con intuición"],
  decision: "shallowRef + triggerRef para colecciones grandes que se actualizan en bloque; ref profundo para estado de UI pequeño.",
  advantages: ["Menos memoria y menos trabajo al leer", "Actualización explícita y predecible"],
  limitations: ["Mutar una fila no notifica sin triggerRef", "Exige disciplina de equipo (convención documentada)"],
  alternatives: ["markRaw por elemento", "Virtualización (ver laboratorio Svelte): complementaria"],
};

const formCode = `const { visibleFields, errors, isValid, payload } = useSchemaForm(schema, model);
// visibleFields = computed(() => schema.filter(f => !f.showWhen || model[f.showWhen.field] === f.showWhen.equals))
// errors        = computed(() => validar sólo los campos visibles)
// payload       = computed(() => valores de los campos visibles)`;

const asyncCode = `const Panel = defineAsyncComponent({
  loader: () => import("./MetricsPanel.vue"),
  loadingComponent: Loading, delay: 0, timeout: 8000,
});
// ErrorBoundary.vue
onErrorCaptured((err) => { error.value = err; emit("error", err); return false; });`;

const reactivityCode = `const rows = shallowRef(makeRows());   // sólo la referencia es reactiva
for (const r of rows.value) r.amount += 1;
triggerRef(rows);                          // notificación explícita
const totals = computed(() => sumByRegion(rows.value));`;
</script>

<template>
  <div class="grid gap-8">
    <header>
      <p class="pf-eyebrow">Casos técnicos</p>
      <h1 class="mt-2 text-2xl font-semibold text-foreground sm:text-3xl">Tres decisiones, tres demostraciones</h1>
    </header>
    <PTabs v-model="active" :tabs="tabs" label="Casos técnicos de Vue">
      <template #panel-form>
        <CaseStudy title="Formulario por esquema" :info="formInfo" :code="formCode"><SchemaFormDemo /></CaseStudy>
      </template>
      <template #panel-async>
        <CaseStudy title="Componentes asíncronos" :info="asyncInfo" :code="asyncCode"><AsyncPanelDemo /></CaseStudy>
      </template>
      <template #panel-reactivity>
        <CaseStudy title="Reactividad medida" :info="reactivityInfo" :code="reactivityCode"><ReactivityDemo /></CaseStudy>
      </template>
    </PTabs>
  </div>
</template>
