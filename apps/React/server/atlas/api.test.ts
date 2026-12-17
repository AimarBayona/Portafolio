/* Pruebas de la API contra PostgreSQL real: routing, cookies, métodos, tres roles, reglas de
   negocio, concurrencia, historial, aislamiento entre espacios, RLS, cuotas, límites y caducidad.
   Requieren ATLAS_TEST_OWNER_URL y ATLAS_TEST_APP_URL (base terminada en _test, se recrea). */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { app, clearRateLimits, closePool, compra, hasDb, owner, reembolso, resetDatabase, Visitor } from "../test/harness.js";

const suite = hasDb ? describe : describe.skip;

suite("API de ATLAS", () => {
  beforeAll(resetDatabase, 120_000);
  beforeEach(clearRateLimits);
  afterAll(closePool);

  describe("routing, métodos y cabeceras", () => {
    const v = new Visitor();

    it("404 con Problem Details en rutas inexistentes", async () => {
      const r = await v.get("/nada");
      expect(r.status).toBe(404);
      expect(r.headers.get("content-type")).toContain("application/problem+json");
      expect(r.body).toMatchObject({ status: 404, title: "No encontrado", instance: "/nada" });
    });

    it("405 con Allow cuando el método no aplica; OPTIONS y HEAD", async () => {
      const r = await v.call("DELETE", "/cases");
      expect(r.status).toBe(405);
      expect(r.headers.get("allow")).toBe("GET, POST, HEAD, OPTIONS");
      const o = await v.call("OPTIONS", "/session");
      expect(o.status).toBe(204);
      expect(o.headers.get("allow")).toBe("GET, POST, DELETE, HEAD, OPTIONS");
      const h = await v.call("HEAD", "/personas");
      expect(h.status).toBe(200);
    });

    it("acepta la ruta reescrita por vercel.json (?__path=) y conserva la consulta", async () => {
      const { handle } = await import("./router.js");
      const r = await handle(new Request("https://atlas.test/api/index?__path=personas&x=1"));
      expect(r.status).toBe(200);
      const n = await handle(new Request("https://atlas.test/api/index?__path=cases/EXP-00001/transitions", { method: "GET" }));
      expect(n.status).toBe(405);
    });

    it("devuelve o propaga X-Correlation-Id", async () => {
      const r = await v.get("/personas", { "x-correlation-id": "prueba-1234" });
      expect(r.headers.get("x-correlation-id")).toBe("prueba-1234");
      const g = await v.get("/personas", { "x-correlation-id": "<script>" });
      expect(g.headers.get("x-correlation-id")).toMatch(/^[0-9a-f-]{36}$/);
    });

    it("rechaza cuerpos que no son JSON, JSON roto y campos fuera de contrato", async () => {
      expect((await v.call("POST", "/session", { raw: "userId=u-sofia", headers: { "content-type": "application/x-www-form-urlencoded" } })).status).toBe(415);
      expect((await v.call("POST", "/session", { raw: "{", headers: { "content-type": "application/json" } })).status).toBe(400);
      expect((await v.post("/session", { userId: "u-sofia", role: "admin" })).status).toBe(400);
      expect((await v.post("/session", { userId: "u-carla" })).status).toBe(400);
    });

    it("bloquea escrituras con Origin de otro sitio", async () => {
      const r = await v.post("/session", { userId: "u-sofia" }, { origin: "https://otro.example" });
      expect(r.status).toBe(403);
    });
  });

  describe("sesión y cookie", () => {
    it("sin cookie no hay sesión; las rutas protegidas responden 401", async () => {
      const v = new Visitor();
      expect((await v.get("/session")).body).toEqual({ session: null });
      expect((await v.get("/cases")).status).toBe(401);
      v.cookie = "atlas_session=inventada";
      expect((await v.get("/cases")).status).toBe(401);
    });

    it("la cookie es opaca, HttpOnly, Secure, SameSite=Lax y limitada a /api", async () => {
      const v = new Visitor();
      const r = await v.login("u-sofia");
      const sc = r.headers.getSetCookie()[0]!;
      expect(sc).toMatch(/^atlas_session=[A-Za-z0-9_-]{43};/);
      for (const attr of ["Path=/api", "HttpOnly", "Secure", "SameSite=Lax", "Expires="]) expect(sc).toContain(attr);
      const s = (await v.get("/session")).body.session;
      expect(s.user).toMatchObject({ id: "u-sofia", role: "operator" });
      expect(new Date(s.workspace.expiresAt).getTime() - Date.now()).toBeGreaterThan(23 * 3600_000);
    });

    it("en la base sólo se guarda el hash del token", async () => {
      const v = new Visitor();
      await v.login("u-ana");
      const token = v.cookie.split("=")[1]!;
      const stored = await owner((c) => c.query("SELECT encode(token_hash, 'hex') AS h FROM platform.session"));
      expect(stored.rows.some((r) => r.h === token)).toBe(false);
      expect(stored.rows.every((r) => r.h.length === 64)).toBe(true);
    });

    it("cambiar de persona conserva el espacio y revoca el token anterior", async () => {
      const v = new Visitor();
      await v.login("u-sofia");
      const first = v.cookie;
      const ws1 = (await v.get("/session")).body.session.workspace.id;
      await v.login("u-valeria");
      const ws2 = (await v.get("/session")).body.session.workspace.id;
      expect(ws2).toBe(ws1);
      const old = new Visitor();
      old.cookie = first;
      expect((await old.get("/cases")).status).toBe(401);
    });

    it("cerrar sesión borra la cookie y revoca el token", async () => {
      const v = new Visitor();
      await v.login("u-diego");
      const token = v.cookie;
      const r = await v.call("DELETE", "/session");
      expect(r.status).toBe(204);
      expect(r.headers.getSetCookie()[0]).toContain("Max-Age=0");
      const again = new Visitor();
      again.cookie = token;
      expect((await again.get("/cases")).status).toBe(401);
    });
  });

  describe("flujo de expedientes con los tres roles", () => {
    const v = new Visitor();
    let id = "";
    let version = 0;
    const im = () => ({ "if-match": `"${version}"` });

    beforeAll(async () => {
      await clearRateLimits();
      await v.login("u-sofia", true);
    });

    it("Operador crea un borrador parcial; el servidor valida lo que llega", async () => {
      const bad = await v.post("/cases", { categoryId: "reembolso", title: "Curso de arquitectura", priority: "medium", data: { importe: 10 } });
      expect(bad.status).toBe(422);
      expect(bad.body.errors).toHaveProperty("importe");
      const r = await v.post("/cases", { categoryId: "reembolso", title: "Curso de arquitectura", priority: "medium", data: { tipo: "Formación" } });
      expect(r.status).toBe(201);
      expect(r.body.case).toMatchObject({ status: "draft", createdBy: "u-sofia", version: 1 });
      expect(r.headers.get("etag")).toBe('"1"');
      expect(r.headers.get("location")).toBe(`/api/atlas/cases/${r.body.case.id}`);
      id = r.body.case.id;
      version = 1;
    });

    it("enviar exige el formulario completo; editar exige If-Match vigente", async () => {
      const incomplete = await v.post(`/cases/${id}/transitions`, { transition: "submit" }, im());
      expect(incomplete.status).toBe(422);
      expect(incomplete.body.errors).toHaveProperty("fechaGasto");
      expect((await v.patch(`/cases/${id}`, { data: reembolso(450_000) })).status).toBe(428);
      expect((await v.patch(`/cases/${id}`, { data: reembolso(450_000) }, { "if-match": '"9"' })).status).toBe(412);
      const ok = await v.patch(`/cases/${id}`, { data: { ...reembolso(450_000), destino: "oculto" } }, im());
      expect(ok.status).toBe(200);
      expect(ok.body.case.amount).toBe(450_000);
      expect(ok.body.case.data).not.toHaveProperty("destino");
      version = ok.body.case.version;
      const sent = await v.post(`/cases/${id}/transitions`, { transition: "submit" }, im());
      expect(sent.status).toBe(200);
      expect(sent.body.case.status).toBe("submitted");
      expect(sent.body.case.dueAt).not.toBeNull();
      version = sent.body.case.version;
    });

    it("segregación de funciones: quien lo creó no puede tomarlo, asignárselo ni aprobarlo", async () => {
      const d = (await v.get(`/cases/${id}`)).body;
      expect(d.transitions.find((t: { id: string }) => t.id === "take").blocked).toMatch(/Segregación/);
      expect((await v.post(`/cases/${id}/transitions`, { transition: "take" }, im())).status).toBe(403);
      expect((await v.put(`/cases/${id}/assignee`, { assigneeId: "u-sofia" }, im())).status).toBe(422);
      expect(d.assignees.map((u: { id: string }) => u.id)).not.toContain("u-sofia");
      expect(d.assignees.map((u: { id: string }) => u.id)).not.toContain("u-ana");
    });

    it("Consulta lee pero no puede escribir ni asignar", async () => {
      await v.login("u-ana");
      const d = await v.get(`/cases/${id}`);
      expect(d.status).toBe(200);
      expect(d.body.canEdit).toBe(false);
      expect(d.body.canAssign).toBe(false);
      expect(d.body.canComment).toBe(false);
      expect(d.body.transitions.every((t: { blocked: string | null }) => t.blocked)).toBe(true);
      expect((await v.post("/cases", { categoryId: "reembolso", title: "No debería", priority: "low", data: {} })).status).toBe(403);
      expect((await v.post(`/cases/${id}/transitions`, { transition: "take" }, im())).status).toBe(403);
      expect((await v.put(`/cases/${id}/assignee`, { assigneeId: "u-diego" }, im())).status).toBe(403);
      expect((await v.post(`/cases/${id}/comments`, { message: "hola" })).status).toBe(403);
      expect((await v.get("/audit")).status).toBe(403);
      expect((await v.post("/workspace/reset")).status).toBe(403);
    });

    it("Administrador asigna; el asignado toma, pide información y el creador responde", async () => {
      await v.login("u-valeria");
      const as = await v.put(`/cases/${id}/assignee`, { assigneeId: "u-diego" }, im());
      expect(as.status).toBe(200);
      expect(as.body.case.assigneeId).toBe("u-diego");
      version = as.body.case.version;

      await v.login("u-diego");
      const take = await v.post(`/cases/${id}/transitions`, { transition: "take" }, im());
      expect(take.status).toBe(200);
      expect(take.body.case).toMatchObject({ status: "in_review", assigneeId: "u-diego" });
      version = take.body.case.version;
      expect((await v.post(`/cases/${id}/transitions`, { transition: "request_info" }, im())).status).toBe(422);
      const ask = await v.post(`/cases/${id}/transitions`, { transition: "request_info", comment: "Adjunta el certificado del curso." }, im());
      expect(ask.body.case.status).toBe("info_requested");
      version = ask.body.case.version;

      await v.login("u-sofia");
      const d = (await v.get(`/cases/${id}`)).body;
      expect(d.canEdit).toBe(true);
      const resume = await v.post(`/cases/${id}/transitions`, { transition: "resume", comment: "Certificado enviado por correo." }, im());
      expect(resume.status).toBe(200);
      expect(resume.body.case.status).toBe("in_review");
      version = resume.body.case.version;
      expect((await v.post(`/cases/${id}/transitions`, { transition: "approve" }, im())).status).toBe(403);
    });

    it("el operador asignado aprueba y cierra; el historial queda completo y ordenado", async () => {
      await v.login("u-diego");
      const ok = await v.post(`/cases/${id}/transitions`, { transition: "approve" }, im());
      expect(ok.status).toBe(200);
      expect(ok.body.case.resolvedAt).not.toBeNull();
      version = ok.body.case.version;
      expect((await v.post(`/cases/${id}/transitions`, { transition: "approve" }, im())).status).toBe(409);
      const closed = await v.post(`/cases/${id}/transitions`, { transition: "close" }, im());
      expect(closed.body.case.status).toBe("closed");
      const steps = closed.body.activity.filter((a: { kind: string }) => a.kind === "transition").map((a: { to: string }) => a.to);
      expect(steps).toEqual(["submitted", "in_review", "info_requested", "in_review", "approved", "closed"]);
      expect(closed.body.activity[0].kind).toBe("created");
      expect(closed.body.activity.some((a: { kind: string; message: string }) => a.kind === "assigned" && a.message === "u-diego")).toBe(true);
    });

    it("por encima de 5.000.000 sólo aprueba el Administrador", async () => {
      await v.login("u-sofia");
      const c = (await v.post("/cases", { categoryId: "compra", title: "Renovación de portátiles", priority: "high", data: compra(3, 2_000_000) })).body.case;
      expect(c.amount).toBe(6_000_000);
      const s = await v.post(`/cases/${c.id}/transitions`, { transition: "submit" }, { "if-match": `"${c.version}"` });
      await v.login("u-diego");
      const t = await v.post(`/cases/${c.id}/transitions`, { transition: "take" }, { "if-match": `"${s.body.case.version}"` });
      const denied = await v.post(`/cases/${c.id}/transitions`, { transition: "approve" }, { "if-match": `"${t.body.case.version}"` });
      expect(denied.status).toBe(403);
      expect(denied.body.detail).toMatch(/límite/);
      await v.login("u-valeria");
      const ok = await v.post(`/cases/${c.id}/transitions`, { transition: "approve" }, { "if-match": `"${t.body.case.version}"` });
      expect(ok.status).toBe(200);
    });

    it("la auditoría registra actor, acción y correlación (sólo Administrador)", async () => {
      await v.login("u-valeria");
      const r = await v.get("/audit");
      expect(r.status).toBe(200);
      const actions = r.body.items.map((i: { action: string }) => i.action);
      for (const a of ["case.create", "case.update", "case.submit", "case.assign", "case.take", "case.request_info", "case.resume", "case.approve", "case.close", "session.start"]) expect(actions).toContain(a);
      expect(r.body.items.every((i: { correlationId: string | null }) => i.correlationId)).toBe(true);
    });

    it("lista paginada por cursor, filtros y totales", async () => {
      const first = await v.get("/cases?limit=10");
      expect(first.body.items).toHaveLength(10);
      expect(first.body.total).toBeGreaterThan(300);
      const second = await v.get(`/cases?limit=10&cursor=${first.body.nextCursor}`);
      const ids = new Set([...first.body.items, ...second.body.items].map((c: { id: string }) => c.id));
      expect(ids.size).toBe(20);
      expect((await v.get("/cases?cursor=basura")).status).toBe(400);
      const open = await v.get("/cases?view=open&limit=100");
      expect(open.body.items.every((c: { status: string }) => ["submitted", "in_review", "info_requested"].includes(c.status))).toBe(true);
      const q = await v.get(`/cases?q=${encodeURIComponent("Renovación de portátiles")}`);
      expect(q.body.total).toBe(1);
      expect((await v.get("/cases?q=%25")).status).toBe(200);
      const sum = (await v.get("/cases/summary")).body;
      expect(sum.open).toBe(open.body.total);
    });

    it("comentarios y concurrencia optimista: dos escrituras con la misma versión, gana una", async () => {
      await v.login("u-sofia");
      const c = (await v.post("/cases", { categoryId: "reembolso", title: "Taxi aeropuerto", priority: "low", data: reembolso(80_000) })).body.case;
      const [a, b] = await Promise.all([v.patch(`/cases/${c.id}`, { title: "Taxi aeropuerto A" }, { "if-match": '"1"' }), v.patch(`/cases/${c.id}`, { title: "Taxi aeropuerto B" }, { "if-match": '"1"' })]);
      expect([a.status, b.status].sort()).toEqual([200, 412]);
      const cm = await v.post(`/cases/${c.id}/comments`, { message: "Adjunto factura." });
      expect(cm.status).toBe(201);
      expect(cm.body.activity.at(-1)).toMatchObject({ kind: "comment", message: "Adjunto factura." });
    });

    it("la validación asíncrona del NIT consulta los datos del espacio", async () => {
      // RLS está forzada también para el propietario: hay que fijar el espacio (aquí, la plantilla).
      const seeded = await owner(async (c) => {
        await c.query("SELECT set_config('app.workspace_id', (SELECT id::text FROM platform.workspace WHERE is_template), false)");
        return c.query("SELECT data->>'nit' AS nit FROM atlas.case_file WHERE category_id = 'proveedor' AND status <> 'rejected' LIMIT 1");
      });
      const nit = seeded.rows[0].nit as string;
      expect((await v.get(`/validate/supplier-tax-id?value=${nit}`)).body.available).toBe(false);
      expect((await v.get("/validate/supplier-tax-id?value=123456789")).body.available).toBe(true);
    });
  });

  describe("aislamiento entre espacios", () => {
    it("un visitante no ve ni modifica lo creado en otro espacio", async () => {
      const a = new Visitor();
      const b = new Visitor();
      await a.login("u-sofia", true);
      await b.login("u-sofia", true);
      const wa = (await a.get("/session")).body.session.workspace.id;
      const wb = (await b.get("/session")).body.session.workspace.id;
      expect(wa).not.toBe(wb);
      const created = (await a.post("/cases", { categoryId: "reembolso", title: "Sólo en el espacio A", priority: "low", data: reembolso(10_000) })).body.case;
      // Mismo identificador correlativo existe en ambos espacios, pero con datos distintos.
      const inB = await b.get(`/cases/${created.id}`);
      expect(inB.status).toBe(404);
      expect((await b.get("/cases?q=Sólo%20en%20el%20espacio%20A")).body.total).toBe(0);
      expect((await b.patch(`/cases/${created.id}`, { title: "intrusión" }, { "if-match": '"1"' })).status).toBe(404);
      expect((await a.get(`/cases/${created.id}`)).body.case.title).toBe("Sólo en el espacio A");
    });

    it("los borradores ajenos no se revelan, ni en la lista ni por identificador", async () => {
      const v = new Visitor();
      await v.login("u-sofia", true);
      const d = (await v.post("/cases", { categoryId: "reembolso", title: "Borrador privado", priority: "low", data: {} })).body.case;
      await v.login("u-diego");
      expect((await v.get(`/cases/${d.id}`)).status).toBe(404);
      expect((await v.get("/cases?q=Borrador%20privado")).body.total).toBe(0);
    });
  });

  describe("RLS y rol de aplicación", () => {
    it("el rol de aplicación no es propietario, ni superusuario, ni BYPASSRLS", async () => {
      const r = await app((c) => c.query("SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user"));
      expect(r.rows[0]).toEqual({ rolsuper: false, rolbypassrls: false });
      const owned = await app((c) => c.query("SELECT count(*)::int AS n FROM pg_tables WHERE schemaname IN ('atlas', 'platform') AND tableowner = current_user"));
      expect(owned.rows[0].n).toBe(0);
    });

    it("sin espacio fijado no ve filas; con un espacio no toca las de otro", async () => {
      const ws = await owner((c) => c.query("SELECT id FROM platform.workspace WHERE NOT is_template ORDER BY created_at LIMIT 2"));
      const [a, b] = ws.rows.map((r) => r.id as string);
      await app(async (c) => {
        expect((await c.query("SELECT count(*)::int AS n FROM atlas.case_file")).rows[0].n).toBe(0);
        await c.query("BEGIN");
        await c.query("SELECT set_config('app.workspace_id', $1, true)", [a]);
        expect((await c.query("SELECT count(*)::int AS n FROM atlas.case_file WHERE workspace_id = $1", [b])).rows[0].n).toBe(0);
        expect((await c.query("UPDATE atlas.case_file SET title = 'x' WHERE workspace_id = $1", [b])).rowCount).toBe(0);
        expect((await c.query("DELETE FROM atlas.case_activity WHERE workspace_id = $1", [b])).rowCount).toBe(0);
        await expect(c.query("INSERT INTO atlas.counter (workspace_id, name, value) VALUES ($1, 'x', 1)", [b])).rejects.toThrow(/row-level security/);
        await c.query("ROLLBACK");
      });
    });

    it("la plantilla sólo se lee durante la copia y nunca se escribe", async () => {
      const t = (await owner((c) => c.query("SELECT id FROM platform.workspace WHERE is_template"))).rows[0].id as string;
      const ws = (await owner((c) => c.query("SELECT id FROM platform.workspace WHERE NOT is_template LIMIT 1"))).rows[0].id as string;
      await app(async (c) => {
        await c.query("BEGIN");
        await c.query("SELECT set_config('app.workspace_id', $1, true), set_config('app.clone_from', $2, true)", [ws, t]);
        expect((await c.query("SELECT count(*)::int AS n FROM atlas.case_file WHERE workspace_id = $1", [t])).rows[0].n).toBeGreaterThan(0);
        expect((await c.query("UPDATE atlas.case_file SET title = 'x' WHERE workspace_id = $1", [t])).rowCount).toBe(0);
        await c.query("ROLLBACK");
      });
    });

    it("las tablas de plataforma sólo son accesibles mediante funciones", async () => {
      await app(async (c) => {
        await expect(c.query("SELECT * FROM platform.session")).rejects.toThrow(/permission denied/);
        await expect(c.query("UPDATE platform.workspace SET expires_at = 'infinity'")).rejects.toThrow(/permission denied/);
        await expect(c.query("UPDATE platform.setting SET value = 0")).rejects.toThrow(/permission denied/);
      });
    });

    it("la aplicación se niega a operar con un rol capaz de saltarse RLS", async () => {
      const { closePool: close, tx } = await import("../db/pool.js");
      await close();
      const prev = process.env["DATABASE_URL"];
      process.env["DATABASE_URL"] = process.env["ATLAS_TEST_OWNER_URL"];
      await expect(tx({}, async () => 1)).rejects.toThrow(/saltarse RLS/);
      await close();
      process.env["DATABASE_URL"] = prev;
      expect(await tx({}, async () => 1)).toBe(1);
    });
  });

  describe("límites, cuotas y caducidad", () => {
    it("rate limiting atómico: con 30 peticiones simultáneas y límite 7 pasan exactamente 7", async () => {
      const key = Buffer.from("clave-de-prueba");
      const results = await Promise.all(
        Array.from({ length: 30 }, () => app(async (c) => (await c.query("SELECT platform.rate_hit($1, 'prueba', '1 minute', 7) AS ok", [key])).rows[0].ok as boolean)),
      );
      expect(results.filter(Boolean)).toHaveLength(7);
    });

    it("la creación de espacios está limitada por IP (429 con Retry-After)", async () => {
      const codes: number[] = [];
      for (let i = 0; i < 11; i++) codes.push((await new Visitor().post("/session", { userId: "u-ana" })).status);
      expect(codes.slice(0, 10).every((c) => c === 201)).toBe(true);
      expect(codes[10]).toBe(429);
    });

    it("la clave del rate limiting es un HMAC, no la IP", async () => {
      await new Visitor().get("/personas");
      const r = await owner((c) => c.query("SELECT encode(key_hash, 'escape') AS k, length(key_hash) AS n FROM platform.rate_limit WHERE scope = 'request' LIMIT 1"));
      expect(r.rows[0].n).toBe(32);
      expect(r.rows[0].k).not.toContain("local");
    });

    it("capacidad global de espacios activos: 503 con Retry-After", async () => {
      await owner((c) => c.query("UPDATE platform.setting SET value = 1 WHERE key = 'max_active_workspaces'"));
      try {
        const r = await new Visitor().post("/session", { userId: "u-ana" });
        expect(r.status).toBe(503);
        expect(r.headers.get("retry-after")).toBe("600");
      } finally {
        await owner((c) => c.query("UPDATE platform.setting SET value = 150 WHERE key = 'max_active_workspaces'"));
      }
    });

    it("la cuota se mide por consumo real y bloquea escrituras al superarla (507)", async () => {
      const v = new Visitor();
      await v.login("u-sofia", true);
      const before = (await v.get("/usage")).body;
      expect(before.bytes).toBeGreaterThan(300_000);
      const c = (await v.post("/cases", { categoryId: "compra", title: "Consumo real", priority: "low", data: compra(1, 1_000_000) })).body.case;
      const after = (await v.get("/usage")).body;
      expect(after.bytes).toBeGreaterThan(before.bytes);
      expect(after.rows).toBe(before.rows + 3); // expediente, actividad y auditoría
      await owner((x) => x.query("UPDATE platform.setting SET value = $1 WHERE key = 'workspace_quota_bytes'", [after.bytes + 100]));
      try {
        const big = await v.patch(`/cases/${c.id}`, { data: { ...compra(1, 1_000_000), justificacion: "x".repeat(590) } }, { "if-match": '"1"' });
        expect(big.status).toBe(507);
      } finally {
        await owner((x) => x.query("UPDATE platform.setting SET value = 4194304 WHERE key = 'workspace_quota_bytes'"));
      }
    });

    it("un espacio caducado deja de responder y la limpieza lo borra en cascada", async () => {
      const v = new Visitor();
      await v.login("u-sofia", true);
      const short = (await v.get("/session")).body.session.workspace.id as string;
      const ws = (await owner((c) => c.query("SELECT id FROM platform.workspace WHERE id::text LIKE $1", [`${short}%`]))).rows[0].id as string;
      await owner((c) => c.query("UPDATE platform.workspace SET expires_at = now() - interval '1 minute' WHERE id = $1", [ws]));
      expect((await v.get("/cases")).status).toBe(401);
      const { handle } = await import("../../api/cron.js").then((m) => ({ handle: m.default.fetch }));
      const r = await handle(new Request("https://atlas.test/api/cron"));
      expect(r.status).toBe(200);
      expect((await r.json()).purged).toBeGreaterThanOrEqual(1);
      const left = await owner(async (c) => {
        await c.query("SELECT set_config('app.workspace_id', $1, false)", [ws]);
        return c.query("SELECT (SELECT count(*) FROM atlas.case_file WHERE workspace_id = $1)::int AS cases, (SELECT count(*) FROM platform.session WHERE workspace_id = $1)::int AS sessions", [ws]);
      });
      expect(left.rows[0]).toEqual({ cases: 0, sessions: 0 });
    });

    it("restablecer (sólo Administrador) recupera la semilla del espacio", async () => {
      const v = new Visitor();
      await v.login("u-sofia", true);
      await v.post("/cases", { categoryId: "reembolso", title: "Se borrará al restablecer", priority: "low", data: {} });
      await v.login("u-valeria");
      expect((await v.post("/workspace/reset")).status).toBe(204);
      await v.login("u-sofia");
      expect((await v.get("/cases?q=Se%20borrar")).body.total).toBe(0);
      expect((await v.get("/cases?limit=1")).body.total).toBeGreaterThan(300);
    });
  });

  describe("migraciones", () => {
    it("son idempotentes y no admiten dos ejecuciones simultáneas", async () => {
      const { migrate } = await import("../db/migrate.js");
      await expect(migrate(() => undefined)).resolves.toBeUndefined();
      await owner(async (c) => {
        await c.query("SELECT pg_advisory_lock(72401903)");
        await expect(migrate(() => undefined)).rejects.toThrow(/en curso/);
        await c.query("SELECT pg_advisory_unlock(72401903)");
      });
    });
  });
});
