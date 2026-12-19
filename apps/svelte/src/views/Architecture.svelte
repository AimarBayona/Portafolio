<script lang="ts">
  import Card from "../lib/ui/Card.svelte";

  const TREE = `apps/svelte/src
├── lib/
│   ├── host.svelte.ts         # HostState (clase con runes) + createContext
│   ├── CaseStudy.svelte       # plantilla de caso técnico (común a los 4 frameworks)
│   └── ui/                    # Button, Card, Tabs sobre design tokens
├── demos/                     # virtualización, transiciones, carga diferida
├── views/                     # Overview, Cases, Architecture
└── styles/app.css             # tokens + Tailwind v4 + marca del frame`;

  const CARDS = [
    ["Host → App", "HostState recibe NAVIGATE y THEME. La sección es un campo $state; el tema lo aplican los tokens vía data-theme."],
    ["App → Host", "El setter de la sección emite ROUTE (un único punto); las demos emiten INTERACTION y svelte:boundary emite FRAME_ERROR."],
    ["Stores", "No se usan: las runes en módulos .svelte.ts cubren el estado compartido. Un store sólo se justificaría para interoperar con APIs basadas en suscripción."],
  ] as const;
</script>

<div class="grid gap-8">
  <header>
    <p class="pf-eyebrow">Arquitectura</p>
    <h1 class="mt-2 text-2xl font-semibold text-foreground sm:text-3xl">Estructura y flujo de datos</h1>
  </header>
  <pre class="pf-code">{TREE}</pre>
  <div class="grid gap-4 md:grid-cols-3" data-tour="flow">
    {#each CARDS as [t, d] (t)}
      <Card>
        <h2 class="font-semibold text-foreground">{t}</h2>
        <p class="mt-2 text-sm text-muted-foreground">{d}</p>
      </Card>
    {/each}
  </div>
</div>
