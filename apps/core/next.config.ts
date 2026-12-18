import type { NextConfig } from "next";
import { resolveFrameUrls } from "@portfolio/contracts";

// Misma resolución que `config/site.ts`: el `src` de cada iframe y su `frame-src` nunca divergen.
const frameOrigins = Object.values(
  resolveFrameUrls({
    react: process.env.NEXT_PUBLIC_FRAME_URL_REACT,
    angular: process.env.NEXT_PUBLIC_FRAME_URL_ANGULAR,
    vue: process.env.NEXT_PUBLIC_FRAME_URL_VUE,
    svelte: process.env.NEXT_PUBLIC_FRAME_URL_SVELTE,
  }),
).map((url) => new URL(url).origin);

/**
 * CSP centrada en la superficie de riesgo real de este sitio: qué puede incrustarse
 * (frame-src), quién puede incrustarlo (frame-ancestors) y vectores clásicos de XSS
 * (object-src, base-uri, form-action). script-src no se restringe para no romper los
 * scripts inline de hidratación/tema; ver docs/SECURITY.md para endurecerla con nonces.
 * frame-ancestors 'self': sólo el propio sitio puede incrustarse (Responsive Lab); cualquier
 * otro origen sigue bloqueado, así que la protección frente a clickjacking se mantiene.
 */
const csp = [
  "default-src 'self'",
  `frame-src 'self' ${frameOrigins.join(" ")}`,
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  `connect-src 'self'${process.env.NODE_ENV === "development" ? " ws: http://localhost:*" : ""}`,
].join("; ");

const nextConfig: NextConfig = {
  transpilePackages: ["@portfolio/contracts", "@portfolio/design-tokens", "@portfolio/content", "@portfolio/onboarding"],
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
