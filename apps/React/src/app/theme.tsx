/* Tema claro/oscuro con los tokens compartidos. /theme.js lo aplica antes de pintar. */
import { useState } from "react";

type Theme = "light" | "dark";
const KEY = "atlas-theme";

const current = (): Theme => (document.documentElement.dataset["theme"] === "dark" ? "dark" : "light");

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(current);
  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
      aria-label={`Cambiar a tema ${next === "dark" ? "oscuro" : "claro"}`}
      onClick={() => {
        document.documentElement.dataset["theme"] = next;
        try {
          localStorage.setItem(KEY, next);
        } catch {
          /* almacenamiento no disponible: el tema dura la visita */
        }
        setTheme(next);
      }}
    >
      {theme === "dark" ? "Claro" : "Oscuro"}
    </button>
  );
}
