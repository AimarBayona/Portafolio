<script setup lang="ts">
import { onErrorCaptured, ref } from "vue";

/**
 * Límite de error: captura errores de render/ciclo de vida de los descendientes,
 * los notifica y evita que se propaguen al errorHandler global (return false).
 */
const emit = defineEmits<{ error: [err: unknown] }>();
defineSlots<{ default(): unknown; fallback(props: { error: Error; reset: () => void }): unknown }>();
const error = ref<Error | null>(null);

onErrorCaptured((err) => {
  error.value = err instanceof Error ? err : new Error(String(err));
  emit("error", err);
  return false;
});

const reset = () => (error.value = null);
</script>

<template>
  <slot v-if="error" name="fallback" :error="error" :reset="reset" />
  <slot v-else />
</template>
