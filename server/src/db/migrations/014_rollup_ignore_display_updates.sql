-- Display-only UPDATEs must not dirty the usage rollups.
--
-- 「清空全部失败历史」 stamps extras.account_failure_history_cleared_at on every
-- historical failed request log. Statement-level UPDATE triggers from 012/013
-- marked every touched hour dirty in both rollups, so until maintenance drained
-- them each account/console read re-aggregated raw rows for thousands of hours
-- (or fell back to the full-history path), blocking the event loop and timing
-- out account details with 408.
--
-- Neither rollup reads that marker, updated_at or ordinal (the upsert rewrites
-- ordinal when a row moves position). An UPDATE now marks an hour dirty only
-- when some other column actually changed. INSERT/DELETE/TRUNCATE are unchanged.

CREATE OR REPLACE FUNCTION usage_rollup_relevant(row_value jsonb) RETURNS jsonb
 LANGUAGE sql IMMUTABLE AS $$
  SELECT (row_value - 'updated_at' - 'ordinal') #- '{extras,account_failure_history_cleared_at}'
$$;

CREATE OR REPLACE FUNCTION account_usage_rollup_mark() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP = 'TRUNCATE' THEN
  UPDATE account_usage_rollup_state SET fingerprint = '';
  RETURN NULL;
 END IF;
 IF TG_OP = 'UPDATE' THEN
  INSERT INTO account_usage_rollup_dirty(hour)
   SELECT DISTINCT floor(extract(epoch FROM changed.created_at) / 3600)::bigint FROM (
    SELECT n.created_at FROM new_rows n LEFT JOIN old_rows o ON o.id = n.id
     WHERE o.id IS NULL OR usage_rollup_relevant(to_jsonb(o)) IS DISTINCT FROM usage_rollup_relevant(to_jsonb(n))
    UNION ALL
    SELECT o.created_at FROM old_rows o LEFT JOIN new_rows n ON n.id = o.id
     WHERE n.id IS NULL OR usage_rollup_relevant(to_jsonb(o)) IS DISTINCT FROM usage_rollup_relevant(to_jsonb(n))
   ) changed
   WHERE changed.created_at IS NOT NULL AND isfinite(changed.created_at);
  RETURN NULL;
 END IF;
 IF TG_OP = 'INSERT' THEN
  INSERT INTO account_usage_rollup_dirty(hour)
   SELECT DISTINCT floor(extract(epoch FROM created_at) / 3600)::bigint FROM new_rows
   WHERE created_at IS NOT NULL AND isfinite(created_at);
 END IF;
 IF TG_OP = 'DELETE' THEN
  INSERT INTO account_usage_rollup_dirty(hour)
   SELECT DISTINCT floor(extract(epoch FROM created_at) / 3600)::bigint FROM old_rows
   WHERE created_at IS NOT NULL AND isfinite(created_at);
 END IF;
 RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION console_usage_rollup_mark() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP = 'TRUNCATE' THEN
  UPDATE console_usage_rollup_state SET fingerprint = '';
  RETURN NULL;
 END IF;
 IF TG_OP = 'UPDATE' THEN
  INSERT INTO console_usage_rollup_dirty(hour)
   SELECT DISTINCT floor(extract(epoch FROM changed.created_at) / 3600)::bigint FROM (
    SELECT n.created_at FROM new_rows n LEFT JOIN old_rows o ON o.id = n.id
     WHERE o.id IS NULL OR usage_rollup_relevant(to_jsonb(o)) IS DISTINCT FROM usage_rollup_relevant(to_jsonb(n))
    UNION ALL
    SELECT o.created_at FROM old_rows o LEFT JOIN new_rows n ON n.id = o.id
     WHERE n.id IS NULL OR usage_rollup_relevant(to_jsonb(o)) IS DISTINCT FROM usage_rollup_relevant(to_jsonb(n))
   ) changed
   WHERE changed.created_at IS NOT NULL AND isfinite(changed.created_at);
  RETURN NULL;
 END IF;
 IF TG_OP = 'INSERT' THEN
  INSERT INTO console_usage_rollup_dirty(hour)
   SELECT DISTINCT floor(extract(epoch FROM created_at) / 3600)::bigint FROM new_rows
   WHERE created_at IS NOT NULL AND isfinite(created_at);
 END IF;
 IF TG_OP = 'DELETE' THEN
  INSERT INTO console_usage_rollup_dirty(hour)
   SELECT DISTINCT floor(extract(epoch FROM created_at) / 3600)::bigint FROM old_rows
   WHERE created_at IS NOT NULL AND isfinite(created_at);
 END IF;
 RETURN NULL;
END;
$$;
