<script setup lang="ts">
import { computed, ref, watch } from "vue";
import SchemaField from "../components/SchemaField.vue";
import PButton from "../components/ui/PButton.vue";
import { useLocalStorage } from "../composables/useLocalStorage";
import { useSchemaForm, type FieldSchema, type FormModel } from "../composables/useSchemaForm";
import { useHost } from "../host/host";

/** Esquema declarativo: añadir un campo no requiere tocar la plantilla. */
const schema = ref<FieldSchema[]>([
  { name: "name", label: "Nombre", type: "text", required: true, minLength: 3 },
  { name: "email", label: "Correo", type: "email", required: true, help: "Sólo se usa en esta demo; no se envía a ningún servidor." },
  {
    name: "kind",
    label: "Tipo de solicitud",
    type: "select",
    required: true,
    options: [
      { value: "feature", label: "Nueva funcionalidad" },
      { value: "integration", label: "Integración con sistema externo" },
      { value: "bug", label: "Incidencia" },
    ],
  },
  {
    name: "system",
    label: "Sistema a integrar",
    type: "text",
    required: true,
    showWhen: { field: "kind", equals: "integration" },
    pattern: { regex: "^[\\p{L}\\p{N} ._-]+$", message: "Usa letras, números, espacios, punto o guion." },
  },
  { name: "volume", label: "Volumen diario estimado", type: "number", min: 1, max: 100000, showWhen: { field: "kind", equals: "integration" } },
  { name: "urgent", label: "Requiere atención prioritaria", type: "checkbox" },
]);

const initial: FormModel = { name: "", email: "", kind: null, system: "", volume: null, urgent: false };
const { value: model, clear } = useLocalStorage<FormModel>("portfolio-vue-draft", initial);
const { visibleFields, errors, isValid, payload, touched, touchAll, resetTouched } = useSchemaForm(schema, model);
const { reportInteraction } = useHost();

const submitted = ref<string | null>(null);
const savedAt = ref<string | null>(null);

// Watcher con propósito explícito: feedback de autoguardado (la persistencia vive en el composable).
watch(model, () => (savedAt.value = new Date().toLocaleTimeString("es-CO")), { deep: true });

const preview = computed(() => JSON.stringify(payload.value, null, 2));
const errorCount = computed(() => Object.keys(errors.value).length);

function submit() {
  touchAll();
  if (!isValid.value) return;
  submitted.value = preview.value;
  reportInteraction("schema-form-submit", String(payload.value.kind));
}

function reset() {
  clear();
  resetTouched();
  submitted.value = null;
  savedAt.value = null;
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
    <form novalidate class="grid content-start gap-4" aria-label="Formulario dirigido por esquema" @submit.prevent="submit">
      <TransitionGroup name="field" tag="div" class="grid gap-4">
        <SchemaField
          v-for="f in visibleFields"
          :key="f.name"
          v-model="model[f.name]!"
          :field="f"
          :error="errors[f.name]"
          :show-error="!!touched[f.name]"
          @blur="touched[f.name] = true"
        />
      </TransitionGroup>
      <div class="flex flex-wrap items-center gap-2 pt-2">
        <PButton type="submit">Validar y generar payload</PButton>
        <PButton variant="outline" @click="reset">Descartar borrador</PButton>
        <span class="text-xs text-muted-foreground" aria-live="polite">
          {{ savedAt ? `Borrador guardado localmente · ${savedAt}` : "Sin cambios" }}
        </span>
      </div>
      <p v-if="Object.keys(touched).length && errorCount" class="text-sm text-danger" role="status">
        {{ errorCount }} {{ errorCount === 1 ? "campo requiere" : "campos requieren" }} atención.
      </p>
    </form>
    <div class="grid content-start gap-3">
      <p class="pf-eyebrow">Payload derivado (computed)</p>
      <pre class="pf-code" aria-label="Vista previa del payload">{{ preview }}</pre>
      <p class="text-xs text-muted-foreground">
        Sólo incluye campos visibles. Si cambias el tipo a «Integración», aparecen dos campos nuevos y entran en la validación sin código adicional.
      </p>
      <p v-if="submitted" class="rounded-md border border-success/40 bg-success-surface p-3 text-sm text-success" role="status">
        Payload válido. Se registró la interacción en el bus del host (no se envía a ningún servidor).
      </p>
    </div>
  </div>
</template>

<style scoped>
.field-enter-active,
.field-leave-active {
  transition:
    opacity var(--motion-base) var(--motion-ease),
    transform var(--motion-base) var(--motion-ease);
}
.field-enter-from,
.field-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
