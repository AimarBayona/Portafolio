"use client";

import type { ThemePreference } from "@portfolio/contracts";
import { useTheme } from "./ThemeProvider";

const OPTIONS: { value: ThemePreference; label: string; icon: string }[] = [
  { value: "light", label: "Tema claro", icon: "M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z" },
  { value: "system", label: "Tema del sistema", icon: "M4 5h16v11H4zM9 20h6m-3-4v4" },
  { value: "dark", label: "Tema oscuro", icon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" },
];

export function ThemeToggle() {
  const { preference, setPreference } = useTheme();
  return (
    <div role="radiogroup" aria-label="Tema de color" className="inline-flex rounded-full border border-border bg-surface p-0.5">
      {OPTIONS.map((opt) => {
        const active = preference === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={opt.label}
            title={opt.label}
            onClick={() => setPreference(opt.value)}
            className={`grid size-8 place-items-center rounded-full transition-colors duration-150 ${
              active ? "bg-surface-inverse text-inverse-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <path d={opt.icon} />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
