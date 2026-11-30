-- PostgresStore appends history rows without reading the table; the next
-- ordinal comes from MAX(ordinal), which these indexes answer in O(log n).
CREATE INDEX request_logs_ordinal_idx ON request_logs(ordinal);
CREATE INDEX usage_records_ordinal_idx ON usage_records(ordinal);
CREATE INDEX audit_logs_ordinal_idx ON audit_logs(ordinal);
CREATE INDEX moderation_logs_ordinal_idx ON moderation_logs(ordinal);
CREATE INDEX alert_deliveries_ordinal_idx ON alert_deliveries(ordinal);
CREATE INDEX onboarding_events_ordinal_idx ON onboarding_events(ordinal);
