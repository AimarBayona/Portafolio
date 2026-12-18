import tailwindcss from "@tailwindcss/vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  // Uno o varios orígenes del host separados por comas (mismo valor que lee connectToHost).
  const host = (env["VITE_PORTFOLIO_HOST_ORIGIN"] || "http://localhost:3000").split(/[\s,]+/).filter(Boolean).join(" ");
  // Sólo el host (y el propio origen en standalone) puede incrustar este microfrontend.
  const headers = { "Content-Security-Policy": `frame-ancestors 'self' ${host}`, "X-Content-Type-Options": "nosniff" };
  return {
    plugins: [tailwindcss(), svelte()],
    // Vitest resuelve por defecto la versión de servidor de Svelte (sin mount); las pruebas de
    // componentes necesitan la del navegador. No afecta a dev ni al build.
    ...(process.env["VITEST"] ? { resolve: { conditions: ["browser"] } } : {}),
    server: { headers },
    preview: { headers, port: 3003 },
    build: { target: "es2022", sourcemap: true },
  };
});
