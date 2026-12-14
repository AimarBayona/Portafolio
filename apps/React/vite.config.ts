import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  // Uno o varios orígenes del host separados por comas (mismo valor que lee connectToHost).
  const host = (env["VITE_PORTFOLIO_HOST_ORIGIN"] || "http://localhost:3000").split(/[\s,]+/).filter(Boolean).join(" ");
  // Sólo el host (y el propio origen en standalone) puede incrustar este microfrontend.
  const headers = { "Content-Security-Policy": `frame-ancestors 'self' ${host}`, "X-Content-Type-Options": "nosniff" };
  return {
    plugins: [tailwindcss(), react()],
    // El laboratorio de rendimiento mide con <Profiler>, que en el build de producción normal
    // no invoca onRender. react-dom/profiling (incluido en react-dom) lo habilita.
    resolve: { alias: [{ find: /^react-dom\/client$/, replacement: "react-dom/profiling" }] },
    server: { headers },
    preview: { headers, port: 3001 },
    build: { target: "es2022", sourcemap: true },
  };
});
