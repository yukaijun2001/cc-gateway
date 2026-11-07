CREATE TABLE history_read_revisions (
 table_name text PRIMARY KEY,
 revision bigint NOT NULL DEFAULT 0
);
INSERT INTO history_read_revisions(table_name) VALUES ('request_logs'), ('usage_records');

CREATE FUNCTION advance_history_read_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 UPDATE history_read_revisions SET revision = revision + 1 WHERE table_name = TG_TABLE_NAME;
 RETURN NULL;
END;
$$;

CREATE TRIGGER request_logs_read_revision AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON request_logs
 FOR EACH STATEMENT EXECUTE FUNCTION advance_history_read_revision();
CREATE TRIGGER usage_records_read_revision AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON usage_records
 FOR EACH STATEMENT EXECUTE FUNCTION advance_history_read_revision();
