-- ATLAS: datos por espacio de demostración. Todas las tablas llevan workspace_id, RLS
-- forzada (también para el propietario) y los disparadores de consumo real.

CREATE SCHEMA IF NOT EXISTS atlas;

CREATE TABLE atlas.app_user (
  workspace_id uuid NOT NULL REFERENCES platform.workspace (id) ON DELETE CASCADE,
  id     text NOT NULL,
  name   text NOT NULL,
  email  text NOT NULL,
  role   text NOT NULL CHECK (role IN ('admin', 'operator', 'viewer')),
  team   text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  PRIMARY KEY (workspace_id, id)
);

CREATE TABLE atlas.role_permission (
  workspace_id uuid NOT NULL REFERENCES platform.workspace (id) ON DELETE CASCADE,
  role        text NOT NULL,
  permissions text[] NOT NULL,
  PRIMARY KEY (workspace_id, role)
);

CREATE TABLE atlas.category (
  workspace_id uuid NOT NULL REFERENCES platform.workspace (id) ON DELETE CASCADE,
  id          text NOT NULL,
  name        text NOT NULL,
  description text NOT NULL,
  sla_hours   integer NOT NULL CHECK (sla_hours > 0),
  active      boolean NOT NULL DEFAULT true,
  PRIMARY KEY (workspace_id, id)
);

CREATE TABLE atlas.counter (
  workspace_id uuid NOT NULL REFERENCES platform.workspace (id) ON DELETE CASCADE,
  name  text NOT NULL,
  value integer NOT NULL,
  PRIMARY KEY (workspace_id, name)
);

CREATE TABLE atlas.case_file (
  workspace_id uuid NOT NULL REFERENCES platform.workspace (id) ON DELETE CASCADE,
  id           text NOT NULL,
  title        text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 160),
  category_id  text NOT NULL,
  status       text NOT NULL CHECK (status IN ('draft', 'submitted', 'in_review', 'info_requested', 'approved', 'rejected', 'closed')),
  priority     text NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  created_by   text NOT NULL,
  assignee_id  text,
  created_at   timestamptz NOT NULL,
  updated_at   timestamptz NOT NULL,
  submitted_at timestamptz,
  resolved_at  timestamptz,
  due_at       timestamptz,
  data         jsonb NOT NULL DEFAULT '{}',
  amount       numeric(16, 2),
  version      integer NOT NULL DEFAULT 1,
  PRIMARY KEY (workspace_id, id),
  FOREIGN KEY (workspace_id, category_id) REFERENCES atlas.category (workspace_id, id),
  FOREIGN KEY (workspace_id, created_by) REFERENCES atlas.app_user (workspace_id, id),
  FOREIGN KEY (workspace_id, assignee_id) REFERENCES atlas.app_user (workspace_id, id),
  CHECK (pg_column_size(data) <= 32768)
);
CREATE INDEX case_status ON atlas.case_file (workspace_id, status, updated_at DESC);
CREATE INDEX case_updated ON atlas.case_file (workspace_id, updated_at DESC, id DESC);
CREATE INDEX case_assignee ON atlas.case_file (workspace_id, assignee_id);

CREATE TABLE atlas.case_activity (
  workspace_id uuid NOT NULL REFERENCES platform.workspace (id) ON DELETE CASCADE,
  id        bigint GENERATED ALWAYS AS IDENTITY,
  case_id   text NOT NULL,
  at        timestamptz NOT NULL,
  actor_id  text NOT NULL,
  kind      text NOT NULL CHECK (kind IN ('created', 'updated', 'transition', 'comment', 'assigned')),
  from_status text,
  to_status   text,
  message   text CHECK (char_length(message) <= 2000),
  PRIMARY KEY (workspace_id, id),
  FOREIGN KEY (workspace_id, case_id) REFERENCES atlas.case_file (workspace_id, id) ON DELETE CASCADE
);
CREATE INDEX activity_case ON atlas.case_activity (workspace_id, case_id, at);

CREATE TABLE atlas.audit_log (
  workspace_id uuid NOT NULL REFERENCES platform.workspace (id) ON DELETE CASCADE,
  id        bigint GENERATED ALWAYS AS IDENTITY,
  at        timestamptz NOT NULL DEFAULT now(),
  actor_id  text NOT NULL,
  action    text NOT NULL,
  target    text NOT NULL,
  detail    jsonb NOT NULL DEFAULT '{}',
  correlation_id text,
  PRIMARY KEY (workspace_id, id)
);
CREATE INDEX audit_at ON atlas.audit_log (workspace_id, at DESC, id DESC);

-- RLS: sólo filas del espacio fijado en la transacción (app.workspace_id). La plantilla se
-- puede leer únicamente mientras se clona (app.clone_from), nunca escribir.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['app_user', 'role_permission', 'category', 'counter', 'case_file', 'case_activity', 'audit_log'] LOOP
    EXECUTE format('ALTER TABLE atlas.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE atlas.%I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format($p$CREATE POLICY ws_read ON atlas.%I FOR SELECT USING (
      workspace_id = nullif(current_setting('app.workspace_id', true), '')::uuid
      OR workspace_id = nullif(current_setting('app.clone_from', true), '')::uuid)$p$, t);
    EXECUTE format($p$CREATE POLICY ws_insert ON atlas.%I FOR INSERT WITH CHECK (workspace_id = nullif(current_setting('app.workspace_id', true), '')::uuid)$p$, t);
    EXECUTE format($p$CREATE POLICY ws_update ON atlas.%I FOR UPDATE USING (workspace_id = nullif(current_setting('app.workspace_id', true), '')::uuid)
      WITH CHECK (workspace_id = nullif(current_setting('app.workspace_id', true), '')::uuid)$p$, t);
    EXECUTE format($p$CREATE POLICY ws_delete ON atlas.%I FOR DELETE USING (workspace_id = nullif(current_setting('app.workspace_id', true), '')::uuid)$p$, t);
    EXECUTE format('CREATE TRIGGER usage_insert AFTER INSERT ON atlas.%I REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION platform.track_insert()', t);
    EXECUTE format('CREATE TRIGGER usage_update AFTER UPDATE ON atlas.%I REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION platform.track_update()', t);
    EXECUTE format('CREATE TRIGGER usage_delete AFTER DELETE ON atlas.%I REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION platform.track_delete()', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON atlas.%I TO atlas_runtime', t);
  END LOOP;
END $$;

GRANT USAGE ON SCHEMA atlas TO atlas_runtime;
