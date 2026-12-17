// Ejecuta un módulo TypeScript del servidor con la misma resolución que Vite (importaciones .js
// que apuntan a .ts) y llama a su exportación `main` o `migrate`. Sin dependencias nuevas.
// Las variables salen del entorno o de .env.local (no versionado); el entorno tiene prioridad.
import { createServer, loadEnv } from "vite";

const [file, fn = "migrate"] = process.argv.slice(2);
Object.assign(process.env, { ...loadEnv("development", process.cwd(), ""), ...process.env });
const vite = await createServer({ configFile: false, logLevel: "error", server: { middlewareMode: true, hmr: false }, appType: "custom" });
try {
  const mod = await vite.ssrLoadModule(file);
  await mod[fn]();
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await vite.close();
}
