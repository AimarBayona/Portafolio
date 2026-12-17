import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// NEXUS es una aplicación independiente: no se incrusta en el portafolio, se abre en su propia URL.
const headers = { "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "strict-origin-when-cross-origin" };

export default defineConfig({
  plugins: [tailwindcss(), react()],
  server: { headers },
  preview: { headers, port: 3005 },
  build: { target: "es2022", sourcemap: true },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});