# Modelo de contenido

Paquete: `@portfolio/content` (`packages/content/src`). Es la **única** fuente de datos profesionales del sitio; los componentes sólo presentan.

## Fuentes

| Clave | Documento |
|-------|-----------|
| `cv` | Hoja de vida actualizada del propietario |
| `carta` | Carta de presentación y perfil profesional |
| `portfolio` | Este repositorio (sólo para las demostraciones que contiene) |

Cada experiencia, proyecto, tecnología y práctica declara sus `sources`. Los tests de integridad (`content.test.ts`) fallan si:

- un elemento `professional` o `complementary` no cita `cv` o `carta`, o un elemento `demo` no cita `portfolio`;
- un proyecto del portafolio no está marcado como demostración (o viceversa), o un proyecto profesional no apunta a una experiencia existente;
- un enlace público sin URL no está registrado en `PENDING_FIELDS`;
- aparece un resultado cuantitativo (porcentaje) sin fuente.

## Niveles de evidencia

| Nivel | Significado | Ejemplo |
|-------|-------------|---------|
| `professional` | Ejercido en un empleo documentado | React/Next.js en SURA México (vía Nelumbo) |
| `complementary` | Documentado como experiencia complementaria, sin empresa/periodo concretos | Microfrontends con Angular |
| `skill` | Competencia declarada en las fuentes, sin proyecto asociado | — |
| `demo` | Demostrado sólo en este portafolio | Protocolo postMessage tipado, laboratorios Vue y Svelte |

Los conceptos de arquitectura sin respaldo se marcan `not-documented` y se muestran como tales en `/architecture`: **Event-Driven Architecture, Microservices, Modular Monolith, Clean/Hexagonal, DDD, CQRS, API Gateway**. Vue y Svelte figuran como `not-documented` respecto de la trayectoria: sus laboratorios son demostraciones.

## Estructura

| Archivo | Contenido |
|---------|-----------|
| `types.ts` | Tipos del modelo (`Profile`, `Experience`, `Project`, `CodeSnippet`, `RequestFlow`, `FrontendPractice`, `DataTechnology`, `TradeOff`, `Capability`, `Technology`, `ArchitectureConcept`, `LeadershipPractice`, `Adr`, `LabEntry`) |
| `profile.ts` | Perfil, contacto público y experiencias |
| `projects.ts` | Proyectos con narrativa (`tagline`, `layout`, necesidad, objetivo, retos, aprendizajes, fragmentos). Los campos sin fuente son `null` o listas vacías y **no generan sección**: la página de proyecto sólo muestra capítulos con información documentada (contexto, responsabilidades, arquitectura, tecnologías e integraciones; decisiones, problemas resueltos y evidencia sólo si existen) |
| `domains.ts` | Contenido de `/engineering/*`: recorridos de petición, prácticas frontend, tecnologías de datos, modelo de datos ilustrativo, fragmentos y criterios de diseño |
| `engineering.ts` | Capacidades por dominio, tecnologías por categoría, conceptos de arquitectura, prácticas de liderazgo, laboratorios |
| `adr.ts` | ADR-001 … ADR-006 |
| `fullstack.ts` | Mapa Full Stack: nodos, conexiones con contrato y recorridos con secuencia |
| `lifecycle.ts` | Ciclo de vida de una tarea (seis etapas). Cita literal del CV en `cv`; tecnologías profesionales verificadas contra el stack o una cita (`quote`); prácticas no detalladas en el CV en `reference` |

### Fragmentos de código (`CodeSnippet.origin`)

- `portfolio`: código real de este repositorio, con `file`. Un test comprueba que el fragmento sigue existiendo literalmente (normalizando espacios) en ese archivo.
- `illustrative`: ejemplo escrito para explicar una técnica (PL/SQL, Spring, Prisma, Mongoose). Se etiqueta en pantalla como "Ejemplo ilustrativo · no es código de clientes", no lleva `file` y los proyectos profesionales no pueden contener fragmentos.
| `index.ts` | `PENDING_FIELDS`, etiquetas de evidencia |

## Campos pendientes (`PENDING_FIELDS`)

| Campo | Motivo |
|-------|--------|
| `profile.contact.linkedin` | URL no incluida en CV ni carta |
| `profile.contact.github` | Resuelto parcialmente: enlaza el repositorio público de este portafolio, no un perfil del CV (por eso queda fuera de `sameAs` en el JSON-LD) |
| `experiences[*].outcomes` | El CV no documenta métricas cuantitativas de resultados |
| `experiences.angular-microfrontends.period` | Periodo y empresas no especificados |
| `certifications` | No se documentan certificaciones |
| `site.url` | Dominio de producción pendiente (`NEXT_PUBLIC_SITE_URL`) |

Mientras un enlace sea `null`, la interfaz lo omite (no se muestran enlaces vacíos ni inventados). Los resultados sin métricas se muestran como «Sin métricas cuantitativas en las fuentes».

## Privacidad

- El teléfono se publica por decisión del propietario (`public: true`, enlace `tel:`), en contacto, pie, `/cv` y JSON-LD (`telephone`).
- El PDF descargable (`apps/core/public/documents/CV_Aimar_Bayona.pdf`) es el CV original con la sección de referencias redactada: los nombres, teléfonos y correos de terceros se eliminan del contenido del PDF (no se tapan) y se sustituyen por «Referencias laborales disponibles a solicitud». La versión web `/cv` tampoco los reproduce. Si el CV cambia, hay que actualizar el modelo de contenido **y** volver a publicar una copia sin datos de terceros.
- Las referencias personales del CV y sus datos de contacto **no se incluyen** en el modelo.
- Se publica el correo profesional y la ciudad (Cúcuta, Colombia).

## Cómo añadir contenido

1. Añade el dato en el archivo correspondiente con `sources` y `evidence`.
2. Si es una métrica, inclúyela sólo si aparece en un documento fuente; si no, deja el campo vacío y registra la ausencia en `PENDING_FIELDS`.
3. `pnpm --filter @portfolio/content test` y `pnpm build`.

## Vistas derivadas

El contenido se escribe una sola vez en `packages/content`; estas vistas sólo lo seleccionan y reordenan, nunca añaden texto profesional:

- `apps/core/src/components/home/compositions/home-model.ts` — perfil, experiencia actual, línea de tiempo, proyectos profesionales y demostrativos y laboratorios para las portadas bento, minimal, corporativa e inmersiva (ADR-007).
- `apps/core/src/app/llms.txt/route.ts` — índice en texto plano para agentes; los proyectos listados como profesionales son los de `kind: "professional"`.
- `apps/core/src/lib/structured-data.ts` — JSON-LD `ProfilePage`, `Person` (sólo tecnologías con evidencia `professional` en `knowsAbout`) y `WebSite`.
