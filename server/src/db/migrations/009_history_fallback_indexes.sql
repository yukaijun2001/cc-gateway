-- readHistoryWindow keeps legacy values stored in `extras` visible through
-- `extras ? key AND ...` fallbacks. Without an index for each fallback branch
-- the whole OR cannot use the column indexes and every console history read
-- scans the full table. These partial indexes only cover rows that actually
-- carry such a legacy key, so they stay tiny and cost nothing on normal writes.
CREATE INDEX request_logs_extras_created_idx ON request_logs(((extras->>'created_at'))) WHERE extras ? 'created_at';
CREATE INDEX request_logs_extras_user_idx ON request_logs(((extras->>'user_id'))) WHERE extras ? 'user_id';
CREATE INDEX request_logs_extras_client_idx ON request_logs(((extras->>'client_id'))) WHERE extras ? 'client_id';
CREATE INDEX request_logs_extras_account_idx ON request_logs(((extras->>'account_id'))) WHERE extras ? 'account_id';
CREATE INDEX request_logs_extras_oauth_account_idx ON request_logs(((extras->>'oauth_account_id'))) WHERE extras ? 'oauth_account_id';
CREATE INDEX usage_records_extras_created_idx ON usage_records(((extras->>'created_at'))) WHERE extras ? 'created_at';
CREATE INDEX usage_records_extras_user_idx ON usage_records(((extras->>'user_id'))) WHERE extras ? 'user_id';
CREATE INDEX usage_records_extras_client_idx ON usage_records(((extras->>'client_id'))) WHERE extras ? 'client_id';
CREATE INDEX usage_records_extras_account_idx ON usage_records(((extras->>'account_id'))) WHERE extras ? 'account_id';
CREATE INDEX usage_records_extras_oauth_account_idx ON usage_records(((extras->>'oauth_account_id'))) WHERE extras ? 'oauth_account_id';
ANALYZE request_logs;
ANALYZE usage_records;
