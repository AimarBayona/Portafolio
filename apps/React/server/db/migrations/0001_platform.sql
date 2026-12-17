-- Plataforma común (ATLAS y, después, COREPULSE): espacios de demostración, sesiones,
-- límites de uso y cuotas. Las tablas no son accesibles para el rol de aplicación: sólo
-- las funciones SECURITY DEFINER de este archivo las tocan.

CREATE SCHEMA IF NOT EXISTS platform;

-- Rol sin login que adopta la aplicación en cada transacción (SET LOCAL ROLE). Sin
-- BYPASSRLS ni propiedad de tablas: las políticas RLS siempre se le aplican.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'atlas_runtime') THEN
    CREATE ROLE atlas_runtime NOLOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;
  END IF;
END $$;

CREATE TABLE platform.workspace (
  id          uuid PRIMARY KEY,
  product     text NOT NULL CHECK (product IN ('atlas', 'pulse')),
  is_template boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL,
  seeded_at   timestamptz,
  seed_version text
);
CREATE UNIQUE INDEX workspace_one_template ON platform.workspace (product) WHERE is_template;
CREATE INDEX workspace_expiry ON platform.workspace (expires_at) WHERE NOT is_template;

CREATE TABLE platform.session (
  token_hash  bytea PRIMARY KEY,               -- SHA-256 del token; el token nunca se guarda
  workspace_id uuid NOT NULL REFERENCES platform.workspace (id) ON DELETE CASCADE,
  user_id     text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL,
  revoked_at  timestamptz
);
CREATE INDEX session_workspace ON platform.session (workspace_id);

-- Ventanas fijas de rate limiting. La clave es un HMAC (con secreto de entorno) de la IP o
-- de la sesión: no es reversible aunque se filtre la tabla.
CREATE TABLE platform.rate_limit (
  key_hash    bytea NOT NULL,
  scope       text NOT NULL,
  window_start timestamptz NOT NULL,
  hits        integer NOT NULL,
  PRIMARY KEY (key_hash, scope, window_start)
);

-- Consumo real por espacio, mantenido por disparadores (bytes de cada fila escrita).
CREATE TABLE platform.workspace_usage (
  workspace_id uuid PRIMARY KEY REFERENCES platform.workspace (id) ON DELETE CASCADE,
  bytes       bigint NOT NULL DEFAULT 0,
  rows        integer NOT NULL DEFAULT 0
);

CREATE TABLE platform.event_log (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at   timestamptz NOT NULL DEFAULT now(),
  kind text NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}'
);

-- Límites de la demostración. Un sólo sitio para ajustarlos.
CREATE TABLE platform.setting (key text PRIMARY KEY, value bigint NOT NULL);
INSERT INTO platform.setting VALUES
  ('workspace_ttl_hours', 24),
  ('max_active_workspaces', 150),
  -- 150 espacios x 4 MB = 600 MB: por debajo del 1 GB del plan gratuito de Neon.
  ('workspace_quota_bytes', 4 * 1024 * 1024),
  ('database_soft_limit_bytes', 800 * 1024 * 1024),
  ('session_ttl_hours', 24);

CREATE FUNCTION platform.setting(k text) RETURNS bigint LANGUAGE sql STABLE AS $$ SELECT value FROM platform.setting WHERE key = k $$;

-- Rate limit atómico: una sola sentencia INSERT … ON CONFLICT incrementa y devuelve el total.
CREATE FUNCTION platform.rate_hit(p_key bytea, p_scope text, p_window interval, p_limit integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = platform, pg_temp AS $$
DECLARE
  w timestamptz := to_timestamp(floor(extract(epoch FROM now()) / extract(epoch FROM p_window)) * extract(epoch FROM p_window));
  n integer;
BEGIN
  INSERT INTO platform.rate_limit AS r (key_hash, scope, window_start, hits) VALUES (p_key, p_scope, w, 1)
  ON CONFLICT (key_hash, scope, window_start) DO UPDATE SET hits = r.hits + 1
  RETURNING hits INTO n;
  RETURN n <= p_limit;
END $$;

-- Limpieza controlada: borra por lotes espacios caducados (en cascada) y ventanas viejas.
CREATE FUNCTION platform.purge_expired(p_batch integer DEFAULT 50)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = platform, pg_temp AS $$
DECLARE n integer;
BEGIN
  WITH gone AS (
    DELETE FROM platform.workspace WHERE id IN (
      SELECT id FROM platform.workspace WHERE NOT is_template AND expires_at < now() ORDER BY expires_at LIMIT p_batch
    ) RETURNING id
  ) SELECT count(*) INTO n FROM gone;
  DELETE FROM platform.rate_limit WHERE window_start < now() - interval '2 hours';
  DELETE FROM platform.session WHERE expires_at < now() - interval '1 hour';
  IF n > 0 THEN INSERT INTO platform.event_log (kind, detail) VALUES ('purge', jsonb_build_object('workspaces', n)); END IF;
  RETURN n;
END $$;

-- Alta de espacio con límites globales. El bloqueo consultivo serializa las altas para que el
-- límite de espacios activos no se supere con peticiones simultáneas.
CREATE FUNCTION platform.create_workspace(p_product text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = platform, pg_temp AS $$
DECLARE
  ws uuid := gen_random_uuid();
  active integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('platform.create_workspace'));
  -- Limpieza perezosa acotada: el cron diario hace el grueso.
  PERFORM platform.purge_expired(5);
  SELECT count(*) INTO active FROM platform.workspace WHERE NOT is_template AND expires_at > now();
  IF active >= platform.setting('max_active_workspaces') THEN
    RAISE EXCEPTION 'capacity: max active workspaces' USING ERRCODE = 'P0001';
  END IF;
  IF pg_database_size(current_database()) >= platform.setting('database_soft_limit_bytes') THEN
    RAISE EXCEPTION 'capacity: database size' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO platform.workspace (id, product, expires_at) VALUES (ws, p_product, now() + make_interval(hours => platform.setting('workspace_ttl_hours')::int));
  INSERT INTO platform.workspace_usage (workspace_id) VALUES (ws);
  RETURN ws;
END $$;

CREATE FUNCTION platform.create_session(p_workspace uuid, p_user text, p_token_hash bytea)
RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path = platform, pg_temp AS $$
DECLARE exp timestamptz;
BEGIN
  SELECT least(w.expires_at, now() + make_interval(hours => platform.setting('session_ttl_hours')::int)) INTO exp
  FROM platform.workspace w WHERE w.id = p_workspace AND w.expires_at > now() AND NOT w.is_template;
  IF exp IS NULL THEN RAISE EXCEPTION 'workspace expired' USING ERRCODE = 'P0002'; END IF;
  INSERT INTO platform.session (token_hash, workspace_id, user_id, expires_at) VALUES (p_token_hash, p_workspace, p_user, exp);
  RETURN exp;
END $$;

CREATE FUNCTION platform.resolve_session(p_token_hash bytea)
RETURNS TABLE (workspace_id uuid, user_id text, expires_at timestamptz, workspace_expires_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = platform, pg_temp AS $$
  SELECT s.workspace_id, s.user_id, s.expires_at, w.expires_at
  FROM platform.session s JOIN platform.workspace w ON w.id = s.workspace_id
  WHERE s.token_hash = p_token_hash AND s.revoked_at IS NULL AND s.expires_at > now() AND w.expires_at > now()
$$;

CREATE FUNCTION platform.revoke_session(p_token_hash bytea)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = platform, pg_temp AS $$
  UPDATE platform.session SET revoked_at = now() WHERE token_hash = p_token_hash AND revoked_at IS NULL
$$;

CREATE FUNCTION platform.workspace_usage_of(p_workspace uuid)
RETURNS TABLE (bytes bigint, rows integer, quota bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = platform, pg_temp AS $$
  SELECT u.bytes, u.rows, platform.setting('workspace_quota_bytes') FROM platform.workspace_usage u WHERE u.workspace_id = p_workspace
$$;

-- Espacio plantilla vigente de un producto y desplazamiento temporal para la copia: las fechas
-- de la semilla se mueven para que parezcan recientes en el momento del alta.
CREATE FUNCTION platform.template_of(p_product text)
RETURNS TABLE (id uuid, seeded_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = platform, pg_temp AS $$
  SELECT w.id, w.seeded_at FROM platform.workspace w WHERE w.product = p_product AND w.is_template AND w.seeded_at IS NOT NULL
$$;

CREATE FUNCTION platform.mark_seeded(p_workspace uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = platform, pg_temp AS $$
  UPDATE platform.workspace SET seeded_at = now() WHERE id = p_workspace
$$;

-- Contabilidad de consumo real. Disparadores por sentencia con tablas de transición: una copia de
-- miles de filas hace una sola actualización. Suma el tamaño real de las filas escritas
-- (pg_column_size, incluidos los JSON), resta el de las borradas y, si un espacio crece por encima
-- de su cuota, aborta la sentencia. plpgsql planifica cada consulta al ejecutarla, así que cada
-- rama sólo toca las tablas de transición que su disparador declara.
CREATE FUNCTION platform.apply_usage(p_ws uuid, p_delta bigint, p_rows integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = platform, pg_temp AS $$
DECLARE used bigint;
BEGIN
  UPDATE platform.workspace_usage SET bytes = greatest(0, bytes + p_delta), rows = greatest(0, rows + p_rows)
  WHERE workspace_id = p_ws RETURNING bytes INTO used;
  IF p_delta > 0 AND used > platform.setting('workspace_quota_bytes') THEN
    RAISE EXCEPTION 'quota exceeded' USING ERRCODE = 'P0003';
  END IF;
END $$;

CREATE FUNCTION platform.track_insert() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = platform, pg_temp AS $$
DECLARE r record;
BEGIN
  FOR r IN SELECT workspace_id AS ws, sum(pg_column_size(n.*))::bigint AS b, count(*)::int AS c FROM new_rows n GROUP BY workspace_id LOOP
    PERFORM platform.apply_usage(r.ws, r.b, r.c);
  END LOOP;
  RETURN NULL;
END $$;

CREATE FUNCTION platform.track_update() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = platform, pg_temp AS $$
DECLARE r record;
BEGIN
  FOR r IN SELECT ws, sum(b)::bigint AS b FROM (
    SELECT workspace_id AS ws, pg_column_size(n.*) AS b FROM new_rows n
    UNION ALL SELECT workspace_id, -pg_column_size(o.*) FROM old_rows o
  ) d GROUP BY ws LOOP
    PERFORM platform.apply_usage(r.ws, r.b, 0);
  END LOOP;
  RETURN NULL;
END $$;

CREATE FUNCTION platform.track_delete() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = platform, pg_temp AS $$
DECLARE r record;
BEGIN
  FOR r IN SELECT workspace_id AS ws, sum(pg_column_size(o.*))::bigint AS b, count(*)::int AS c FROM old_rows o GROUP BY workspace_id LOOP
    PERFORM platform.apply_usage(r.ws, -r.b, -r.c);
  END LOOP;
  RETURN NULL;
END $$;

REVOKE ALL ON ALL TABLES IN SCHEMA platform FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA platform FROM PUBLIC;
GRANT USAGE ON SCHEMA platform TO atlas_runtime;
GRANT EXECUTE ON FUNCTION
  platform.rate_hit(bytea, text, interval, integer),
  platform.create_workspace(text),
  platform.create_session(uuid, text, bytea),
  platform.resolve_session(bytea),
  platform.revoke_session(bytea),
  platform.workspace_usage_of(uuid),
  platform.template_of(text),
  platform.mark_seeded(uuid),
  platform.purge_expired(integer)
TO atlas_runtime;
