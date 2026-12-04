<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";

  type Variant = "primary" | "outline" | "danger";
  let { variant = "primary", type = "button", children, ...rest }: HTMLButtonAttributes & { variant?: Variant; children: Snippet } = $props();

  /** Mismo contrato visual que Button de React/Vue y del core (tokens compartidos). */
  const variants: Record<Variant, string> = {
    primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
    outline: "border border-border-strong bg-transparent text-foreground hover:bg-surface-2",
    danger: "border border-danger/40 bg-danger-surface text-danger hover:border-danger",
  };
</script>

<button
  {type}
  {...rest}
  class="inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 {variants[variant]}"
>
  {@render children()}
</button>
