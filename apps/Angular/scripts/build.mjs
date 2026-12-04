// Build de producción con el origen del host inyectado desde el entorno.
// `define` de angular.json no puede leer variables de entorno; este wrapper sí.
//   PORTFOLIO_HOST_ORIGIN (o VITE_PORTFOLIO_HOST_ORIGIN) = "https://core.dominio[,https://otro]"
// Sin variable se usa el `define` de angular.json (producción: dominio del core; desarrollo: localhost).
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const raw = (process.env.PORTFOLIO_HOST_ORIGIN ?? process.env.VITE_PORTFOLIO_HOST_ORIGIN ?? "").trim();
const args = ["build", ...process.argv.slice(2)];

if (raw) {
  const origins = raw.split(/[\s,]+/).filter(Boolean).map((value) => {
    try {
      return new URL(value).origin;
    } catch {
      console.error(`PORTFOLIO_HOST_ORIGIN contiene una URL inválida: ${value}`);
      process.exit(1);
    }
  });
  args.push(`--define=PORTFOLIO_HOST_ORIGIN=${JSON.stringify(origins.join(","))}`);
  console.log(`[build] Orígenes del host autorizados: ${origins.join(", ")}`);
} else {
  console.log("[build] PORTFOLIO_HOST_ORIGIN no definido: se usa el define de angular.json para la configuración elegida.");
}

const require = createRequire(import.meta.url);
const ngBin = join(dirname(require.resolve("@angular/cli/package.json")), "bin", "ng.js");
const result = spawnSync(process.execPath, [ngBin, ...args], { stdio: "inherit" });
process.exit(result.status ?? 1);
