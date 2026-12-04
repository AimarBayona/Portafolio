# @portfolio/core — Next.js 16 (host)

Experiencia principal y orquestador de los microfrontends. Puerto dev: **3000**.

## Rutas

| Ruta | Contenido |
|------|-----------|
| `/` | Hero, perfil ejecutivo, capacidades, panorama tecnológico, experiencia, proyectos, arquitectura y liderazgo, laboratorio, contacto |
| `/architecture` | Diagramas (integración, SDK, ecosistema, secuencia), ADRs, estrategias |
| `/cv` | CV imprimible (sin teléfono ni referencias) |
| `/lab`, `/lab/[framework]` | Índice y laboratorios embebidos (`#sección` como enlace profundo) |
| `sitemap.xml`, `robots.txt`, `opengraph-image` | SEO; JSON-LD `Person` + `ProfilePage` en el layout |

## Estructura

```
src/
├── app/                 # rutas, metadata, SEO
├── components/
│   ├── home/            # secciones de la portada (datos desde @portfolio/content)
│   ├── diagrams/        # diagramas SVG accesibles
│   ├── lab/             # FrameHost + useFrameBridge (protocolo v2)
│   ├── layout/          # cabecera (menú móvil accesible) y pie
│   ├── theme/           # ThemeProvider (useSyncExternalStore) y ThemeToggle
│   └── ui/              # Button, Card, Evidence, Section, Reveal
├── config/site.ts       # SITE_URL, FRAME_URLS, timeout de handshake, navegación
└── lib/structured-data.ts
```

Notas de Next 16: `cacheComponents` activo (los datos de URL van dentro de `<Suspense>`), tipos `PageProps` generados en build, CSP y cabeceras en `next.config.ts`.

Variables: ver la tabla del [README raíz](../../README.md#variables-de-entorno).
