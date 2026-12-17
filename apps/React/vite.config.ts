/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import type { IncomingMessage, ServerResponse } from "node:http";
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from "vite";

/**
 * En desarrollo, el mismo manejador fetch que despliega Vercel (api/index.ts y api/cron.ts) se
 * monta como middleware de Vite: sin CLI de Vercel ni servidor aparte.
 */
function apiDevServer(): Plugin {
  const toRequest = async (req: IncomingMessage): Promise<Request> => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
    const body = req.method === "GET" || req.method === "HEAD" ? undefined : Buffer.concat(chunks);
    return new Request(`http://${req.headers.host ?? "localhost"}${req.url ?? "/"}`, { method: req.method, headers, body });
  };
  const send = async (res: ServerResponse, r: Response) => {
    res.statusCode = r.status;
    r.headers.forEach((v, k) => k !== "set-cookie" && res.setHeader(k, v));
    const cookies = r.headers.getSetCookie();
    if (cookies.length) res.setHeader("set-cookie", cookies);
    res.end(Buffer.from(await r.arrayBuffer()));
  };
  const mount = (server: ViteDevServer, prefix: string, entry: string) =>
    server.middlewares.use(prefix, (req, res, next) => {
      req.url = req.originalUrl ?? req.url;
      server
        .ssrLoadModule(entry)
        .then(async (mod: Record<string, unknown>) => send(res, await (mod["default"] as { fetch: (r: Request) => Promise<Response> }).fetch(await toRequest(req))))
        .catch(next);
    });
  return {
    name: "atlas-api-dev",
    configureServer(server) {
      mount(server, "/api/atlas", "/api/index.ts");
      mount(server, "/api/cron", "/api/cron.ts");
    },
  };
}

export default defineConfig(({ mode }) => {
  // Variables del servidor (DATABASE_URL…) para el middleware de desarrollo. No llegan al cliente:
  // Vite sólo expone al navegador las que empiezan por VITE_.
  Object.assign(process.env, { ...loadEnv(mode, process.cwd(), ""), ...process.env });
  const headers = { "Content-Security-Policy": "frame-ancestors 'self' http://localhost:3000", "X-Content-Type-Options": "nosniff" };
  return {
    plugins: [tailwindcss(), react(), apiDevServer()],
    server: { headers },
    preview: { headers, port: 3001 },
    build: { target: "es2022", sourcemap: true },
    test: { include: ["server/**/*.test.ts", "src/**/*.test.ts"], environment: "node", fileParallelism: false, testTimeout: 30_000, hookTimeout: 60_000 },
  };
});
