CREATE TABLE IF NOT EXISTS dispatch_articles (
  slug TEXT PRIMARY KEY,
  notion_page_id TEXT UNIQUE,
  title TEXT NOT NULL,
  published_date TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT 'Editorial Team',
  role TEXT NOT NULL DEFAULT 'Editorial Team',
  category TEXT NOT NULL DEFAULT 'Venture Building',
  read_time TEXT NOT NULL,
  snippet TEXT NOT NULL,
  quote TEXT NOT NULL,
  sections_json TEXT NOT NULL,
  takeaways_json TEXT NOT NULL,
  references_json TEXT NOT NULL DEFAULT '[]',
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_dispatch_articles_updated
  ON dispatch_articles(updated_at DESC);
