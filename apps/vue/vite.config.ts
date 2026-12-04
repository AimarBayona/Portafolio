import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const host = env["VITE_PORTFOLIO_HOST_ORIGIN"] ?? "http://localhost:3000";
  // Sólo el host (y el propio origen en standalone) puede incrustar este microfrontend.
  const headers = { "Content-Security-Policy": `frame-ancestors 'self' ${host}`, "X-Content-Type-Options": "nosniff" };
  return {
    plugins: [tailwindcss(), vue()],
    server: { headers },
    preview: { headers, port: 3002 },
    build: { target: "es2022", sourcemap: true },
  };
});
