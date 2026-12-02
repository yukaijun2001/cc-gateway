-- Incremental hourly rollup for the account-pool report (account-usage-rollup.ts).
-- Rows are produced by the same JavaScript normalizer and dedup as the
-- full-history path; triggers only record which hours need recomputing.
CREATE TABLE account_usage_rollup (
 hour bigint NOT NULL,
 bucket_kind smallint NOT NULL,
 bucket_id text NOT NULL,
 requests double precision NOT NULL DEFAULT 0,
 tokens double precision NOT NULL DEFAULT 0,
 input_tokens double precision NOT NULL DEFAULT 0,
 output_tokens double precision NOT NULL DEFAULT 0,
 cache_read double precision NOT NULL DEFAULT 0,
 cache_write double precision NOT NULL DEFAULT 0,
 cost double precision NOT NULL DEFAULT 0,
 official_cost double precision NOT NULL DEFAULT 0,
 weighted_multiplier double precision NOT NULL DEFAULT 0,
 opus double precision NOT NULL DEFAULT 0,
 fable double precision NOT NULL DEFAULT 0,
 cache_credit_loss double precision NOT NULL DEFAULT 0,
 row_count bigint NOT NULL DEFAULT 0,
 usage_rows bigint NOT NULL DEFAULT 0,
 ok_count bigint NOT NULL DEFAULT 0,
 limited_count bigint NOT NULL DEFAULT 0,
 explicit_official_cost double precision NOT NULL DEFAULT 0,
 PRIMARY KEY (hour, bucket_kind, bucket_id)
);

CREATE TABLE account_usage_rollup_dirty (
 id bigserial PRIMARY KEY,
 hour bigint NOT NULL
);
CREATE INDEX account_usage_rollup_dirty_hour ON account_usage_rollup_dirty (hour);

CREATE TABLE account_usage_rollup_state (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 fingerprint text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'building',
 cursor_hour bigint
);
INSERT INTO account_usage_rollup_state DEFAULT VALUES;

CREATE FUNCTION account_usage_rollup_mark() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP = 'TRUNCATE' THEN
  UPDATE account_usage_rollup_state SET fingerprint = '';
  RETURN NULL;
 END IF;
 IF TG_OP IN ('INSERT', 'UPDATE') THEN
  INSERT INTO account_usage_rollup_dirty(hour)
   SELECT DISTINCT floor(extract(epoch FROM created_at) / 3600)::bigint FROM new_rows
   WHERE created_at IS NOT NULL AND isfinite(created_at);
 END IF;
 IF TG_OP IN ('UPDATE', 'DELETE') THEN
  INSERT INTO account_usage_rollup_dirty(hour)
   SELECT DISTINCT floor(extract(epoch FROM created_at) / 3600)::bigint FROM old_rows
   WHERE created_at IS NOT NULL AND isfinite(created_at);
 END IF;
 RETURN NULL;
END;
$$;

CREATE TRIGGER request_logs_rollup_insert AFTER INSERT ON request_logs
 REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION account_usage_rollup_mark();
CREATE TRIGGER request_logs_rollup_update AFTER UPDATE ON request_logs
 REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION account_usage_rollup_mark();
CREATE TRIGGER request_logs_rollup_delete AFTER DELETE ON request_logs
 REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION account_usage_rollup_mark();
CREATE TRIGGER request_logs_rollup_truncate AFTER TRUNCATE ON request_logs
 FOR EACH STATEMENT EXECUTE FUNCTION account_usage_rollup_mark();
CREATE TRIGGER usage_records_rollup_insert AFTER INSERT ON usage_records
 REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION account_usage_rollup_mark();
CREATE TRIGGER usage_records_rollup_update AFTER UPDATE ON usage_records
 REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION account_usage_rollup_mark();
CREATE TRIGGER usage_records_rollup_delete AFTER DELETE ON usage_records
 REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION account_usage_rollup_mark();
CREATE TRIGGER usage_records_rollup_truncate AFTER TRUNCATE ON usage_records
 FOR EACH STATEMENT EXECUTE FUNCTION account_usage_rollup_mark();

-- Rows whose time is not the plain column force the full-history fallback.
CREATE INDEX request_logs_rollup_legacy ON request_logs (id)
 WHERE created_at IS NULL OR NOT isfinite(created_at) OR extras ? 'created_at' OR extras ? 'createdAt';
CREATE INDEX usage_records_rollup_legacy ON usage_records (id)
 WHERE created_at IS NULL OR NOT isfinite(created_at) OR extras ? 'created_at' OR extras ? 'createdAt';
