import { profile, projects } from "@portfolio/content";
import { SITE_URL } from "@/config/site";

/**
 * /llms.txt: índice en texto plano para agentes y LLM. Se genera desde el mismo modelo
 * de contenido que el sitio, así que no puede contradecirlo.
 */
export function GET() {
  const pro = projects.filter((p) => p.kind === "professional");
  const body = [
    `# ${profile.name} — Portafolio`,
    "",
    `> ${profile.headline}. Sitio en español. Las secciones distinguen experiencia profesional (respaldada por el CV), formación complementaria, conocimiento y demostraciones de este repositorio.`,
    "",
    "## Perfil",
    `- [Inicio](${SITE_URL}/): perfil, experiencia, proyectos y contacto`,
    `- [CV](${SITE_URL}/cv): versión web del CV; PDF en ${SITE_URL}/documents/CV_Aimar_Bayona.pdf`,
    "",
    "## Proyectos profesionales",
    ...pro.map((p) => `- [${p.name}](${SITE_URL}/projects/${p.id})`),
    "",
    "## Ingeniería y demostraciones (proyecto demostrativo, no trabajo para clientes)",
    `- [Laboratorio](${SITE_URL}/lab): microfrontends React, Angular, Vue y Svelte integrados por postMessage`,
    `- [Cockpit](${SITE_URL}/cockpit): caso real documentado (sin datos del cliente): consola React, BFF Express, MongoDB, microservicio Spring Boot sobre PL/SQL de Oracle y flujo de IA con revisión humana`,
    `- [Angular ↔ React](${SITE_URL}/lab/integration): demostración funcional de intercambio de un registro de negocio entre dos microfrontends a través del host, con validación, revisiones y conflictos`,
    `- [Monitor del ecosistema](${SITE_URL}/lab/monitor): handshake, mensajes, contratos y métricas de los microfrontends medidos en el navegador`,
    `- [Arquitectura y ADR](${SITE_URL}/architecture)`,
    `- [Oracle, SQL y PL/SQL](${SITE_URL}/engineering/oracle): paquetes, lotes, errores y frontera con el servicio Java (fragmentos ilustrativos)`,
    `- [MongoDB](${SITE_URL}/engineering/mongodb): modelado, índices, agregaciones y el caso real de la consola (fragmentos ilustrativos)`,
    `- [Design System](${SITE_URL}/design-system)`,
    `- [IA en el flujo de trabajo](${SITE_URL}/ai-workflow)`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
