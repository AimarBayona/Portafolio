import type { NextConfig } from "next";
import { FRAME_DEV_URLS } from "@portfolio/contracts";

const frameOrigins = [
  process.env.NEXT_PUBLIC_FRAME_URL_REACT ?? FRAME_DEV_URLS.react,
  process.env.NEXT_PUBLIC_FRAME_URL_ANGULAR ?? FRAME_DEV_URLS.angular,
  process.env.NEXT_PUBLIC_FRAME_URL_VUE ?? FRAME_DEV_URLS.vue,
  process.env.NEXT_PUBLIC_FRAME_URL_SVELTE ?? FRAME_DEV_URLS.svelte,
].map((url) => new URL(url).origin);

/**
 * CSP centrada en la superficie de riesgo real de este sitio: qué puede incrustarse
 * (frame-src), quién puede incrustarlo (frame-ancestors) y vectores clásicos de XSS
 * (object-src, base-uri, form-action). script-src no se restringe para no romper los
 * scripts inline de hidratación/tema; ver docs/SECURITY.md para endurecerla con nonces.
 */
const csp = [
  "default-src 'self'",
  `frame-src 'self' ${frameOrigins.join(" ")}`,
  "frame-ancestors 'none'",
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
  transpilePackages: ["@portfolio/contracts", "@portfolio/design-tokens", "@portfolio/content"],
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
