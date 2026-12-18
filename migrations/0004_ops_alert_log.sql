CREATE TABLE IF NOT EXISTS ops_alert_log (
  dedupe_key TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  issue_id TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ops_alert_log_created_at
  ON ops_alert_log(created_at DESC);
