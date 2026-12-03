-- Incremental hourly rollup for the admin overview and the user dashboard
-- (console-usage-rollup.ts). Rows are produced by the same JavaScript point
-- builders as the row-by-row path; triggers only record which hours need
-- recomputing. source: 0 = overview, 1 = dashboard usage, 2 = dashboard logs.
CREATE TABLE console_usage_rollup (
 hour bigint NOT NULL,
 source smallint NOT NULL,
 d_user text NOT NULL DEFAULT '',
 d_account text NOT NULL DEFAULT '',
 d_oauth text NOT NULL DEFAULT '',
 d_group text NOT NULL DEFAULT '',
 d_client text NOT NULL DEFAULT '',
 d_client_name text NOT NULL DEFAULT '',
 d_model text NOT NULL DEFAULT '',
 d_block text NOT NULL DEFAULT '',
 n bigint NOT NULL DEFAULT 0,
 req double precision NOT NULL DEFAULT 0,
 req_b double precision NOT NULL DEFAULT 0,
 ok double precision NOT NULL DEFAULT 0,
 blocked double precision NOT NULL DEFAULT 0,
 tokens double precision NOT NULL DEFAULT 0,
 tokens_z double precision NOT NULL DEFAULT 0,
 cost double precision NOT NULL DEFAULT 0,
 official double precision NOT NULL DEFAULT 0,
 weighted double precision NOT NULL DEFAULT 0,
 cache_read double precision NOT NULL DEFAULT 0,
 cache_write double precision NOT NULL DEFAULT 0,
 input_tokens double precision NOT NULL DEFAULT 0,
 PRIMARY KEY (hour, source, d_user, d_account, d_oauth, d_group, d_client, d_client_name, d_model, d_block)
);
CREATE INDEX console_usage_rollup_user_hour ON console_usage_rollup (d_user, hour) WHERE source IN (1, 2);

CREATE TABLE console_usage_rollup_dirty (
 id bigserial PRIMARY KEY,
 hour bigint NOT NULL
);
CREATE INDEX console_usage_rollup_dirty_hour ON console_usage_rollup_dirty (hour);

CREATE TABLE console_usage_rollup_state (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 fingerprint text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'building',
 cursor_hour bigint
);
INSERT INTO console_usage_rollup_state DEFAULT VALUES;

CREATE FUNCTION console_usage_rollup_mark() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP = 'TRUNCATE' THEN
  UPDATE console_usage_rollup_state SET fingerprint = '';
  RETURN NULL;
 END IF;
 IF TG_OP IN ('INSERT', 'UPDATE') THEN
  INSERT INTO console_usage_rollup_dirty(hour)
   SELECT DISTINCT floor(extract(epoch FROM created_at) / 3600)::bigint FROM new_rows
   WHERE created_at IS NOT NULL AND isfinite(created_at);
 END IF;
 IF TG_OP IN ('UPDATE', 'DELETE') THEN
  INSERT INTO console_usage_rollup_dirty(hour)
   SELECT DISTINCT floor(extract(epoch FROM created_at) / 3600)::bigint FROM old_rows
   WHERE created_at IS NOT NULL AND isfinite(created_at);
 END IF;
 RETURN NULL;
END;
$$;

CREATE TRIGGER request_logs_console_rollup_insert AFTER INSERT ON request_logs
 REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION console_usage_rollup_mark();
CREATE TRIGGER request_logs_console_rollup_update AFTER UPDATE ON request_logs
 REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION console_usage_rollup_mark();
CREATE TRIGGER request_logs_console_rollup_delete AFTER DELETE ON request_logs
 REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION console_usage_rollup_mark();
CREATE TRIGGER request_logs_console_rollup_truncate AFTER TRUNCATE ON request_logs
 FOR EACH STATEMENT EXECUTE FUNCTION console_usage_rollup_mark();
CREATE TRIGGER usage_records_console_rollup_insert AFTER INSERT ON usage_records
 REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION console_usage_rollup_mark();
CREATE TRIGGER usage_records_console_rollup_update AFTER UPDATE ON usage_records
 REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION console_usage_rollup_mark();
CREATE TRIGGER usage_records_console_rollup_delete AFTER DELETE ON usage_records
 REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION console_usage_rollup_mark();
CREATE TRIGGER usage_records_console_rollup_truncate AFTER TRUNCATE ON usage_records
 FOR EACH STATEMENT EXECUTE FUNCTION console_usage_rollup_mark();

-- Rows whose extras user id differs from the column can match a user's history
-- query through the column while decoding to the extras id; the per-user
-- dashboard then falls back to the row-by-row path.
CREATE INDEX request_logs_console_rollup_user_conflict ON request_logs (id)
 WHERE extras ? 'user_id' AND user_id IS NOT NULL AND (extras->>'user_id') IS DISTINCT FROM user_id::text;
CREATE INDEX usage_records_console_rollup_user_conflict ON usage_records (id)
 WHERE extras ? 'user_id' AND user_id IS NOT NULL AND (extras->>'user_id') IS DISTINCT FROM user_id::text;
