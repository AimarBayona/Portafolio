<script setup lang="ts">
export type CaseInfo = {
  problem: string;
  context: string;
  constraints: string[];
  decision: string;
  advantages: string[];
  limitations: string[];
  alternatives: string[];
};

/** Plantilla de caso técnico (misma estructura en los cuatro frameworks). La demo llega por slot. */
defineProps<{ title: string; info: CaseInfo; code: string }>();
defineSlots<{ default(): unknown }>();
</script>

<template>
  <section :aria-label="title" class="grid gap-6">
    <div class="grid gap-5 lg:grid-cols-2">
      <dl class="grid content-start gap-4 text-[0.9375rem] leading-relaxed">
        <div><dt class="pf-eyebrow">Problema</dt><dd class="mt-1">{{ info.problem }}</dd></div>
        <div><dt class="pf-eyebrow">Contexto</dt><dd class="mt-1">{{ info.context }}</dd></div>
        <div>
          <dt class="pf-eyebrow">Restricciones</dt>
          <dd class="mt-1"><ul class="grid gap-1"><li v-for="c in info.constraints" :key="c">{{ c }}</li></ul></dd>
        </div>
        <div><dt class="pf-eyebrow">Decisión</dt><dd class="mt-1">{{ info.decision }}</dd></div>
      </dl>
      <dl class="grid content-start gap-4 text-[0.9375rem] leading-relaxed">
        <div>
          <dt class="pf-eyebrow">Ventajas</dt>
          <dd class="mt-1"><ul class="grid gap-1"><li v-for="c in info.advantages" :key="c">+ {{ c }}</li></ul></dd>
        </div>
        <div>
          <dt class="pf-eyebrow">Limitaciones</dt>
          <dd class="mt-1"><ul class="grid gap-1"><li v-for="c in info.limitations" :key="c">− {{ c }}</li></ul></dd>
        </div>
        <div>
          <dt class="pf-eyebrow">Alternativas consideradas</dt>
          <dd class="mt-1"><ul class="grid gap-1"><li v-for="c in info.alternatives" :key="c">{{ c }}</li></ul></dd>
        </div>
      </dl>
    </div>
    <div class="rounded-lg border border-border bg-surface p-4 sm:p-6" style="border-top: 2px solid var(--color-brand)">
      <p class="pf-eyebrow mb-4">Demostración ejecutable</p>
      <slot />
    </div>
    <details>
      <summary class="cursor-pointer text-sm font-medium">Implementación representativa</summary>
      <pre class="pf-code mt-3"><code>{{ code }}</code></pre>
    </details>
  </section>
</template>
