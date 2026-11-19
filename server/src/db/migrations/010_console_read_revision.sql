CREATE TABLE console_read_revision (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 revision bigint NOT NULL DEFAULT 0
);
INSERT INTO console_read_revision(singleton) VALUES (true);

CREATE FUNCTION advance_console_read_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 UPDATE console_read_revision SET revision = revision + 1 WHERE singleton = true;
 RETURN NULL;
END;
$$;

DO $$
DECLARE entity text;
BEGIN
 FOREACH entity IN ARRAY ARRAY['users', 'vendors', 'groups', 'plans', 'subscriptions', 'orders',
   'outbound_proxies', 'policy_templates', 'disguise_templates', 'tls_profiles', 'settings']
 LOOP
  EXECUTE format('CREATE TRIGGER console_read_revision AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON %I FOR EACH STATEMENT EXECUTE FUNCTION advance_console_read_revision()', entity);
 END LOOP;
END;
$$;

CREATE TRIGGER console_account_directory_insert_delete AFTER INSERT OR DELETE ON oauth_accounts
 FOR EACH ROW EXECUTE FUNCTION advance_console_read_revision();
CREATE TRIGGER console_account_directory_truncate AFTER TRUNCATE ON oauth_accounts
 FOR EACH STATEMENT EXECUTE FUNCTION advance_console_read_revision();
CREATE FUNCTION advance_console_account_directory_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS (SELECT 1 FROM old_accounts before_row FULL JOIN new_accounts after_row USING (id)
   WHERE ROW(before_row.id, before_row.owner_user_id, before_row.group_id, before_row.deleted_at, before_row.status, before_row.enabled,
      before_row.policy_template_id, before_row.cc_template_id, before_row.disguise_template_id, before_row.tls_profile_id,
      before_row.extras->'group_ids', before_row.name, before_row.email)
   IS DISTINCT FROM ROW(after_row.id, after_row.owner_user_id, after_row.group_id, after_row.deleted_at, after_row.status, after_row.enabled,
      after_row.policy_template_id, after_row.cc_template_id, after_row.disguise_template_id, after_row.tls_profile_id,
      after_row.extras->'group_ids', after_row.name, after_row.email)) THEN
   UPDATE console_read_revision SET revision = revision + 1 WHERE singleton = true;
 END IF;
 RETURN NULL;
END;
$$;
CREATE TRIGGER console_account_directory_update AFTER UPDATE ON oauth_accounts
 REFERENCING OLD TABLE AS old_accounts NEW TABLE AS new_accounts
 FOR EACH STATEMENT EXECUTE FUNCTION advance_console_account_directory_revision();

CREATE TRIGGER console_client_directory_insert_delete AFTER INSERT OR DELETE ON api_keys
 FOR EACH ROW EXECUTE FUNCTION advance_console_read_revision();
CREATE TRIGGER console_client_directory_truncate AFTER TRUNCATE ON api_keys
 FOR EACH STATEMENT EXECUTE FUNCTION advance_console_read_revision();
CREATE FUNCTION advance_console_client_directory_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS (SELECT 1 FROM old_clients before_row FULL JOIN new_clients after_row USING (id)
   WHERE (to_jsonb(before_row) - ARRAY['spend_usd', 'used_usd', 'last_used_at', 'updated_at', 'field_names', 'string_fields', 'numeric_formats'])
   IS DISTINCT FROM (to_jsonb(after_row) - ARRAY['spend_usd', 'used_usd', 'last_used_at', 'updated_at', 'field_names', 'string_fields', 'numeric_formats'])) THEN
   UPDATE console_read_revision SET revision = revision + 1 WHERE singleton = true;
 END IF;
 RETURN NULL;
END;
$$;
CREATE TRIGGER console_client_directory_update AFTER UPDATE ON api_keys
 REFERENCING OLD TABLE AS old_clients NEW TABLE AS new_clients
 FOR EACH STATEMENT EXECUTE FUNCTION advance_console_client_directory_revision();
