-- Bounded sensitive diagnostics stay outside hot history/accounting snapshots.
CREATE TABLE request_log_details (
 log_id uuid PRIMARY KEY REFERENCES request_logs(id) ON DELETE CASCADE,
 details jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX request_logs_trace_lookup_idx ON request_logs(trace_id);
