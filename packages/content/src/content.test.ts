import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  adrs,
  CASE_EDGES,
  CASE_LAYERS,
  evaluateGate,
  REQUEST_TRACE,
  backendSnippets,
  capabilities,
  dataTechnologies,
  documentSnippets,
  mongoSnippets,
  experiences,
  frontendPractices,
  JOURNEYS,
  LIFECYCLE,
  leadership,
  MAP_DOMAINS,
  MAP_EDGES,
  MAP_NODES,
  PENDING_FIELDS,
  plsqlSnippets,
  profile,
  projects,
  requestFlows,
  technologies,
  type CodeSnippet,
} from "./index";

const ROOT = new URL("../../../", import.meta.url);
const allSnippets: CodeSnippet[] = [...projects.flatMap((p) => p.snippets), ...backendSnippets, ...plsqlSnippets, ...documentSnippets, ...mongoSnippets];

/** Compara ignorando indentación y finales de línea: un extracto puede estar dedentado. */
const normalize = (code: string) =>
  code
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n");

describe("integridad del modelo de contenido", () => {
  it("toda afirmación profesional o complementaria cita el CV o la carta", () => {
    const sourced = [...experiences, ...projects, ...technologies, ...leadership, ...requestFlows, ...dataTechnologies];
    for (const item of sourced) {
      if (item.evidence === "professional" || item.evidence === "complementary") {
        expect(item.sources.some((s) => s === "cv" || s === "carta"), JSON.stringify(item).slice(0, 80)).toBe(true);
      }
      if (item.evidence === "demo") expect(item.sources).toContain("portfolio");
    }
  });

  it("los proyectos demostrativos nunca se presentan como profesionales", () => {
    for (const p of projects) {
      expect(p.kind === "portfolio").toBe(p.evidence === "demo");
      if (p.kind === "professional") expect(experiences.some((e) => e.id === p.experienceId)).toBe(true);
    }
  });

  it("los enlaces sin URL están registrados como pendientes", () => {
    for (const link of profile.contact.filter((c) => c.public && c.href === null)) {
      expect(PENDING_FIELDS.some((p) => p.field === `profile.contact.${link.kind}`)).toBe(true);
    }
  });

  it("no hay resultados cuantitativos sin fuente (ningún número inventado en outcomes)", () => {
    for (const e of experiences) expect(e.outcomes).toEqual([]);
    for (const p of projects) for (const o of p.outcomes) expect(o).not.toMatch(/\d+\s*%/);
  });

  it("identificadores únicos", () => {
    const ids = [...experiences.map((e) => e.id), ...projects.map((p) => p.id), ...capabilities.map((c) => c.id)];
    expect(new Set(ids).size).toBe(ids.length);
    const snippetIds = allSnippets.map((s) => s.id);
    expect(new Set(snippetIds).size).toBe(snippetIds.length);
  });

  it("los ADR citados por los proyectos existen", () => {
    const known = new Set(adrs.map((a) => a.id));
    for (const p of projects) for (const ref of p.decisions.join(" ").match(/ADR-\d{3}/g) ?? []) expect(known.has(ref), `${p.id} → ${ref}`).toBe(true);
  });
});

describe("fragmentos de código", () => {
  it("un fragmento `portfolio` existe literalmente en su archivo (no puede quedar desactualizado)", () => {
    for (const s of allSnippets.filter((x) => x.origin === "portfolio")) {
      expect(s.file, s.id).toBeTruthy();
      const source = readFileSync(new URL(s.file!, ROOT), "utf8");
      expect(normalize(source).includes(normalize(s.code)), `${s.id} no coincide con ${s.file}`).toBe(true);
    }
  });

  it("los proyectos profesionales no muestran código: no se publica código de clientes", () => {
    for (const p of projects.filter((x) => x.kind === "professional")) expect(p.snippets).toEqual([]);
  });

  it("los ejemplos de dominio son ilustrativos y no citan archivos", () => {
    for (const s of [...backendSnippets, ...plsqlSnippets, ...documentSnippets, ...mongoSnippets]) {
      expect(s.origin, s.id).toBe("illustrative");
      expect(s.file, s.id).toBeUndefined();
    }
  });
});

describe("dominios de ingeniería", () => {
  it("las prácticas frontend enlazan rutas existentes del sitio", () => {
    const routes = /^\/(architecture|responsive|lab\/(react|angular|vue|svelte)(#(overview|cases|architecture|components|state|performance|resilience|forms|signals|di|rxjs|routing|dashboard))?)$/;
    for (const p of frontendPractices) {
      expect(p.demos.length, p.id).toBeGreaterThan(0);
      for (const d of p.demos) expect(d.href, `${p.id}: ${d.href}`).toMatch(routes);
      // Una práctica profesional o complementaria debe describir la experiencia que la respalda.
      if (p.evidence === "professional" || p.evidence === "complementary") expect(p.professional, p.id).toBeTruthy();
      if (p.evidence === "demo") expect(p.professional, p.id).toBeNull();
    }
  });

  it("los recorridos de petición sólo usan tecnologías con respaldo", () => {
    const known = new Set([...technologies.map((t) => t.name), "REST", "RxJS", "SDKs internos"]);
    for (const flow of requestFlows) for (const step of flow.steps) for (const t of step.tech) expect(known.has(t), `${flow.id}/${step.id}: ${t}`).toBe(true);
  });
});

describe("mapa Full Stack", () => {
  const ids = new Set(MAP_NODES.map((n) => n.id));
  const edgeKeys = new Set(MAP_EDGES.map((e) => `${e.from}>${e.to}`));

  it("ids únicos, dominios conocidos y aristas entre nodos existentes", () => {
    expect(ids.size).toBe(MAP_NODES.length);
    const domains = new Set(MAP_DOMAINS.map((d) => d.id));
    for (const n of MAP_NODES) expect(domains.has(n.domain), n.id).toBe(true);
    for (const e of MAP_EDGES) {
      expect(ids.has(e.from), e.from).toBe(true);
      expect(ids.has(e.to), e.to).toBe(true);
    }
  });

  it("los recorridos sólo pisan nodos y aristas del mapa", () => {
    for (const j of JOURNEYS)
      for (const s of j.steps) {
        for (const n of s.nodes) expect(ids.has(n), `${j.id}: ${n}`).toBe(true);
        for (const e of s.edges) expect(edgeKeys.has(e), `${j.id}: ${e}`).toBe(true);
      }
  });

  it("los mensajes de secuencia unen nodos del mapa; las notas son locales", () => {
    for (const j of JOURNEYS)
      for (const s of j.steps)
        for (const m of s.seq ?? []) {
          expect(ids.has(m.from) && ids.has(m.to), `${j.id}: ${m.from}>${m.to}`).toBe(true);
          expect(m.kind === "note" ? m.from === m.to : m.from !== m.to, `${j.id}: ${m.label}`).toBe(true);
        }
  });

  it("toda conexión asíncrona documenta su contrato y su manejo de fallos", () => {
    for (const e of MAP_EDGES.filter((x) => x.kind === "async")) {
      expect(e.contract, `${e.from}>${e.to}`).toBeDefined();
      expect(e.contract!.onFailure.length, `${e.from}>${e.to}`).toBeGreaterThan(0);
    }
  });

  it("un nodo profesional sólo nombra tecnologías del stack de alguna experiencia", () => {
    // Integridad: el mapa no puede ascender a "profesional" lo que el CV no respalda.
    const stack = new Set(experiences.filter((e) => e.evidence === "professional").flatMap((e) => e.stack));
    for (const n of MAP_NODES.filter((x) => x.evidence === "professional")) for (const t of n.tech) expect(stack.has(t), `${n.id}: ${t}`).toBe(true);
  });

  it("los nodos de referencia se declaran como arquitectura de referencia", () => {
    for (const n of MAP_NODES.filter((x) => x.evidence === "reference")) expect(n.basis, n.id).toMatch(/referencia/i);
  });

  it("los proyectos enlazados existen", () => {
    const projectIds = new Set(projects.map((p) => p.id));
    for (const n of MAP_NODES) if (n.projectId) expect(projectIds.has(n.projectId), n.id).toBe(true);
  });
});

describe("ciclo de vida de una tarea", () => {
  const cvText = experiences.flatMap((e) => [...e.responsibilities, ...e.leadership]).join("\n");
  const stack = new Set(experiences.filter((e) => e.evidence === "professional").flatMap((e) => e.stack));
  const nodeIds = new Set(MAP_NODES.map((n) => n.id));

  it("seis etapas con ids únicos que apuntan a nodos del mapa", () => {
    expect(LIFECYCLE).toHaveLength(6);
    expect(new Set(LIFECYCLE.map((s) => s.id)).size).toBe(6);
    for (const s of LIFECYCLE) for (const n of s.nodes) expect(nodeIds.has(n), `${s.id}: ${n}`).toBe(true);
  });

  it("las responsabilidades citadas son literales del CV", () => {
    for (const s of LIFECYCLE) for (const line of s.cv) expect(cvText.includes(line), `${s.id}: ${line}`).toBe(true);
  });

  it("una tecnología profesional está en un stack o cita literalmente el CV", () => {
    for (const s of LIFECYCLE)
      for (const t of s.tech.filter((x) => x.evidence === "professional")) {
        const ok = stack.has(t.name) || (t.quote !== undefined && cvText.includes(t.quote));
        expect(ok, `${s.id}: ${t.name}`).toBe(true);
      }
  });
});

describe("caso del Cockpit", () => {
  it("no expone nombres privados del proyecto ni del cliente", async () => {
    const src = readFileSync(new URL("./cockpit-case.ts", import.meta.url), "utf8").toLowerCase();
    for (const term of ["sura", "alea", "bonalta", "pkg_", "adm-comercial", "personaunica", "persona unica", "bonusconfig", "segurossura", "localhost", "http://", "https://"])
      expect(src.includes(term), term).toBe(false);
  });

  it("el quality gate reimplementado respeta las reglas críticas", () => {
    const ok = { build: true, tests: true, acceptanceCriteria: true, positiveScenarios: true, negativeScenarios: true, postmanExecuted: true } as const;
    expect(evaluateGate(ok).passed).toBe(true);
    expect(evaluateGate({ ...ok, build: false }).readyForReview).toBe(false);
    expect(evaluateGate({ ...ok, acceptanceCriteria: false }).failedCritical).toContain("criterios de aceptación");
    const notRun = evaluateGate({ ...ok, build: null, postmanExecuted: null });
    expect(notRun.passed).toBe(true);
    expect(notRun.notRun).toEqual(["build", "colección Postman"]);
    expect(evaluateGate({ ...ok, tests: false })).toMatchObject({ passed: false, readyForReview: true });
  });

  it("cada arista y paso del recorrido usa capas existentes", () => {
    const ids = new Set(CASE_LAYERS.map((l) => l.id));
    for (const e of CASE_EDGES) expect(ids.has(e.from) && ids.has(e.to), `${e.from}>${e.to}`).toBe(true);
    for (const s of REQUEST_TRACE) expect(ids.has(s.layer), s.layer).toBe(true);
  });
});
