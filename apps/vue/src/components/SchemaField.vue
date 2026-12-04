<script setup lang="ts">
import { computed, useId } from "vue";
import type { FieldSchema } from "../composables/useSchemaForm";

/** Campo genérico: el tipo de control lo decide el esquema. v-model vía defineModel. */
const props = defineProps<{ field: FieldSchema; error?: string; showError: boolean }>();
const model = defineModel<string | number | boolean | null>({ required: true });
const emit = defineEmits<{ blur: [] }>();

const id = useId();
const errorId = computed(() => `${id}-error`);
const helpId = computed(() => `${id}-help`);
const describedBy = computed(() => [props.field.help ? helpId.value : "", props.showError && props.error ? errorId.value : ""].filter(Boolean).join(" ") || undefined);
const inputClass = computed(() => [
  "mt-1.5 min-h-11 w-full rounded-md border bg-surface px-3 text-foreground placeholder:text-subtle-foreground",
  props.showError && props.error ? "border-danger" : "border-border-strong",
]);
</script>

<template>
  <div>
    <template v-if="field.type === 'checkbox'">
      <label :for="id" class="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-foreground">
        <input :id="id" v-model="model" type="checkbox" class="size-4 accent-[var(--color-brand-ink)]" :aria-describedby="describedBy" @blur="emit('blur')" />
        {{ field.label }}
      </label>
    </template>
    <template v-else>
      <label :for="id" class="text-sm font-medium text-foreground">
        {{ field.label }}<span v-if="field.required" aria-hidden="true" class="text-danger"> *</span>
      </label>
      <select
        v-if="field.type === 'select'"
        :id="id"
        v-model="model"
        :class="inputClass"
        :aria-invalid="showError && !!error"
        :aria-describedby="describedBy"
        :required="field.required"
        @blur="emit('blur')"
      >
        <option :value="null" disabled>Selecciona…</option>
        <option v-for="o in field.options" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
      <input
        v-else-if="field.type === 'number'"
        :id="id"
        v-model.number="model"
        type="number"
        inputmode="numeric"
        :min="field.min"
        :max="field.max"
        :class="inputClass"
        :aria-invalid="showError && !!error"
        :aria-describedby="describedBy"
        :required="field.required"
        @blur="emit('blur')"
      />
      <input
        v-else
        :id="id"
        v-model.trim="model"
        :type="field.type"
        :class="inputClass"
        :aria-invalid="showError && !!error"
        :aria-describedby="describedBy"
        :required="field.required"
        @blur="emit('blur')"
      />
    </template>
    <p v-if="field.help" :id="helpId" class="mt-1 text-xs text-muted-foreground">{{ field.help }}</p>
    <p v-if="showError && error" :id="errorId" class="mt-1 text-xs text-danger" role="alert">{{ error }}</p>
  </div>
</template>
