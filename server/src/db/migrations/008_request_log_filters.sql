CREATE INDEX request_logs_filter_window_idx
  ON request_logs(created_at DESC, id DESC, status, status_code, blocked, block_source, streaming);
CREATE INDEX request_logs_model_window_idx
  ON request_logs(lower(request_model), created_at DESC, id DESC);
