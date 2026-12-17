import { computeAmount, FORMS } from "../../src/domain/forms.js";
import type { Activity, CaseRecord, CaseStatus, Category, FormValues, Priority, User } from "../../src/domain/types.js";

/* Datos sintéticos y deterministas de «Grupo Aster», una empresa ficticia. Se generan una vez en el
   espacio plantilla; cada visitante recibe una copia con las fechas desplazadas al momento actual. */

function prng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Personas de la demostración (las cuatro primeras se ofrecen al entrar). */
export const USERS: User[] = [
  { id: "u-valeria", name: "Valeria Torres", email: "valeria.torres@aster.example", role: "admin", team: "Plataforma", active: true },
  { id: "u-sofia", name: "Sofía Mejía", email: "sofia.mejia@aster.example", role: "operator", team: "Mesa de operaciones", active: true },
  { id: "u-diego", name: "Diego Rojas", email: "diego.rojas@aster.example", role: "operator", team: "Mesa de operaciones", active: true },
  { id: "u-ana", name: "Ana Restrepo", email: "ana.restrepo@aster.example", role: "viewer", team: "Auditoría interna", active: true },
  { id: "u-carla", name: "Carla Núñez", email: "carla.nunez@aster.example", role: "operator", team: "Compras", active: true },
  { id: "u-ramon", name: "Ramón Herrera", email: "ramon.herrera@aster.example", role: "operator", team: "Finanzas", active: true },
  { id: "u-luis", name: "Luis Cárdenas", email: "luis.cardenas@aster.example", role: "operator", team: "Comercial", active: true },
  { id: "u-pablo", name: "Pablo Ortiz", email: "pablo.ortiz@aster.example", role: "operator", team: "Comercial", active: false },
];

export const PERSONA_IDS = ["u-valeria", "u-sofia", "u-diego", "u-ana"] as const;

export const CATEGORIES: Category[] = [
  { id: "proveedor", name: "Alta de proveedor", description: "Registro de un proveedor nuevo con sus datos de pago.", slaHours: 72, active: true },
  { id: "compra", name: "Solicitud de compra", description: "Compra de bienes o servicios con líneas de detalle.", slaHours: 48, active: true },
  { id: "reembolso", name: "Reembolso de gastos", description: "Devolución de gastos asumidos por un colaborador.", slaHours: 96, active: true },
  { id: "incidencia", name: "Incidencia de servicio", description: "Fallo en un sistema interno que afecta a usuarios.", slaHours: 8, active: true },
  { id: "datos-cliente", name: "Actualización de datos de cliente", description: "Cambio de dirección, teléfono o correo de un cliente.", slaHours: 24, active: true },
];

const COMPANIES = ["Ferretería Los Andes", "Logística del Caribe", "Papelería Central", "Servicios Andinos", "Tecnologías Nova", "Alimentos La Pradera", "Transportes Sabana", "Consultores Delta"];
const ITEMS = ["Portátiles", "Licencias de software", "Sillas ergonómicas", "Papel de impresión", "Servicio de mensajería", "Monitores", "Capacitación externa", "Material de oficina"];
const CITIES = ["Bogotá", "Medellín", "Cali", "Barranquilla", "Bucaramanga", "Cúcuta"];

/** Cambiarla regenera el espacio plantilla en la siguiente migración. */
export const SEED_VERSION = "2026-12-17.1";

export type Seed = { users: User[]; categories: Category[]; cases: CaseRecord[]; activities: Activity[] };

export function generateSeed(now = new Date(), count = 400): Seed {
  const r = prng(20261216);
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const H = 3_600_000;
  const creators = USERS.filter((u) => u.role === "operator");
  const reviewers = USERS.filter((u) => u.role === "operator" && u.active);
  const day = (t: number) => new Date(t).toISOString().slice(0, 10);

  const cases: CaseRecord[] = [];
  const activities: Activity[] = [];
  let act = 0;
  const log = (a: Omit<Activity, "id">) => activities.push({ id: String(++act), ...a });

  for (let i = 0; i < count; i++) {
    const cat = pick(CATEGORIES);
    const creator = pick(creators);
    const created = now.getTime() - r() * 120 * 24 * H;
    const { data, title } = fakeData(cat.id, r, pick, int, day(created));
    const priority: Priority = cat.id === "incidencia" ? (data["impacto"] === "Alto" ? "critical" : data["impacto"] === "Medio" ? "high" : "medium") : pick(["low", "medium", "medium", "high"] as const);
    const amount = computeAmount(FORMS[cat.id], data);

    // Línea de tiempo plausible; el estado es el último paso que ya ocurrió. Respeta la segregación de funciones.
    const reviewer = pick(reviewers.filter((u) => u.id !== creator.id));
    const decider = (amount ?? 0) > 5_000_000 ? USERS[0]! : pick(reviewers.filter((u) => u.id !== creator.id));
    const steps: { at: number; to: CaseStatus; actor: string; message?: string }[] = [];
    const draftOnly = r() < 0.03;
    const submitted = created + r() * 2 * H;
    const taken = submitted + cat.slaHours * (0.05 + r() * 0.5) * H;
    const infoLoop = r() < 0.2;
    const infoAt = taken + int(1, 20) * H;
    const resumeAt = infoAt + int(2, 60) * H;
    const decideAt = (infoLoop ? resumeAt : taken) + cat.slaHours * (0.1 + r() * 0.9) * H;
    const approved = r() < 0.8;
    const closeAt = decideAt + int(1, 72) * H;
    if (!draftOnly) {
      steps.push({ at: submitted, to: "submitted", actor: creator.id });
      steps.push({ at: taken, to: "in_review", actor: reviewer.id });
      if (infoLoop) {
        steps.push({ at: infoAt, to: "info_requested", actor: reviewer.id, message: "Falta un soporte. Por favor aclara el detalle o completa el dato pendiente." });
        steps.push({ at: resumeAt, to: "in_review", actor: creator.id, message: "Información completada." });
      }
      steps.push({ at: decideAt, to: approved ? "approved" : "rejected", actor: decider.id, message: approved ? undefined : "No cumple la política vigente para este tipo de solicitud." });
      steps.push({ at: closeAt, to: "closed", actor: reviewer.id });
    }
    const happened = steps.filter((s) => s.at <= now.getTime());
    const status: CaseStatus = happened.at(-1)?.to ?? "draft";
    const last = happened.at(-1)?.at ?? created;
    const id = `EXP-${String(i + 1).padStart(5, "0")}`;
    const resolved = happened.find((s) => s.to === "approved" || s.to === "rejected");

    cases.push({
      id,
      title,
      categoryId: cat.id,
      status,
      priority,
      createdBy: creator.id,
      assigneeId: happened.some((s) => s.to === "in_review") ? reviewer.id : null,
      createdAt: new Date(created).toISOString(),
      updatedAt: new Date(last).toISOString(),
      submittedAt: draftOnly ? null : new Date(submitted).toISOString(),
      resolvedAt: resolved ? new Date(resolved.at).toISOString() : null,
      dueAt: draftOnly ? null : new Date(submitted + cat.slaHours * H).toISOString(),
      data,
      amount,
      version: 1 + happened.length,
    });
    log({ caseId: id, at: new Date(created).toISOString(), actorId: creator.id, kind: "created" });
    let prev: CaseStatus = "draft";
    for (const s of happened) {
      if (s.to === "in_review" && prev === "submitted") log({ caseId: id, at: new Date(s.at).toISOString(), actorId: s.actor, kind: "assigned", message: s.actor });
      log({ caseId: id, at: new Date(s.at).toISOString(), actorId: s.actor, kind: "transition", from: prev, to: s.to, message: s.message ?? null });
      prev = s.to;
    }
  }
  return { users: USERS.map((u) => ({ ...u })), categories: CATEGORIES.map((c) => ({ ...c })), cases, activities };
}
function fakeData(categoryId: string, r: () => number, pick: <T>(xs: readonly T[]) => T, int: (a: number, b: number) => number, date: string): { data: FormValues; title: string } {
  switch (categoryId) {
    case "proveedor": {
      const name = `${pick(COMPANIES)} S.A.S.`;
      const intl = r() < 0.2;
      const transfer = r() < 0.7;
      return {
        title: `Alta de proveedor · ${name}`,
        data: { razonSocial: name, nit: String(int(800000000, 999999999)), origen: intl ? "Internacional" : "Nacional", ...(intl ? { pais: pick(["Perú", "Ecuador", "México"]) } : {}), correo: `compras@${name.split(" ")[0]!.toLowerCase()}.example`, transferencia: transfer, ...(transfer ? { banco: pick(["Banco Andino", "Banco del Valle", "Cooperativa Central"]), cuenta: String(int(10000000, 99999999999)) } : {}) },
      };
    }
    case "compra": {
      const items = Array.from({ length: int(1, 4) }, () => ({ descripcion: pick(ITEMS), cantidad: int(1, 20), precio: int(20, 2500) * 1000 }));
      return { title: `Compra · ${items[0]!.descripcion}${items.length > 1 ? ` y ${items.length - 1} más` : ""}`, data: { centroCosto: pick(["Operaciones", "Tecnología", "Comercial", "Talento humano", "Finanzas"]), urgente: false, justificacion: "Reposición necesaria para mantener la operación del área durante el trimestre.", items } };
    }
    case "reembolso": {
      const tipo = pick(["Viaje", "Alimentación", "Formación"] as const);
      return { title: `Reembolso · ${tipo}`, data: { fechaGasto: date, tipo, ...(tipo === "Viaje" ? { destino: pick(CITIES) } : {}), importe: int(30, 1800) * 1000, detalle: "" } };
    }
    case "incidencia": {
      const sistema = pick(["Portal de clientes", "Facturación", "Inventario", "Nómina", "Correo corporativo"]);
      const impacto = pick(["Bajo", "Medio", "Medio", "Alto"] as const);
      return { title: `Incidencia · ${sistema}`, data: { sistema, impacto, afectados: int(1, 800), ...(impacto === "Alto" ? { solucionTemporal: pick(["Sí", "No"]) } : {}), pasos: "Al abrir el módulo y guardar un registro aparece un error genérico y no se conserva el cambio." } };
    }
    default: {
      const campo = pick(["Dirección", "Teléfono", "Correo"] as const);
      const value = campo === "Dirección" ? { nuevaDireccion: `Calle ${int(1, 120)} # ${int(1, 90)}-${int(1, 99)}` } : campo === "Teléfono" ? { nuevoTelefono: `3${int(100000000, 209999999)}` } : { nuevoCorreo: `cliente${int(100, 999)}@correo.example` };
      return { title: `Datos de cliente · ${campo}`, data: { cliente: `CL-${String(int(1, 99999)).padStart(5, "0")}`, campo, ...value, motivo: "Solicitud del cliente por canal telefónico." } };
    }
  }
}
