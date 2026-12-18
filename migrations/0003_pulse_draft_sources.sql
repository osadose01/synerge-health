CREATE TABLE IF NOT EXISTS pulse_draft_sources (
  url TEXT PRIMARY KEY,
  notion_page_id TEXT,
  created_at INTEGER NOT NULL
);
