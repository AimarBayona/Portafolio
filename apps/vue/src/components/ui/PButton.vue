<script setup lang="ts">
type Variant = "primary" | "outline" | "danger";
withDefaults(defineProps<{ variant?: Variant; type?: "button" | "submit" | "reset" }>(), { variant: "primary", type: "button" });

/** Mismo contrato visual que Button de React y del core (tokens compartidos). */
const variantClass: Record<Variant, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
  outline: "border border-border-strong bg-transparent text-foreground hover:bg-surface-2",
  danger: "border border-danger/40 bg-danger-surface text-danger hover:border-danger",
};
</script>

<template>
  <button
    :type="type"
    class="inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50"
    :class="variantClass[variant]"
  >
    <slot />
  </button>
</template>
