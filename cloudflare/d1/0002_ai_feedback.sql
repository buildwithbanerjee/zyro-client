-- Zyro AI feedback (D1 database bound as DB). The site creates these tables on first use,
-- so running this by hand is optional. Additive only; re-running is safe.
CREATE TABLE IF NOT EXISTS ai_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  rating TEXT NOT NULL CHECK (rating IN ('up','down')),
  reason TEXT,                -- wrong | unanswered | outdated | unclear | other (thumbs down only)
  question TEXT NOT NULL,
  answer TEXT,
  page TEXT,
  sources TEXT,               -- comma-separated site pages the answer cited
  offline INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS ai_unanswered (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  question TEXT NOT NULL,
  page TEXT,
  reason TEXT NOT NULL        -- no_context (nothing on the site matched) | not_sure (the AI said it did not know)
);
CREATE INDEX IF NOT EXISTS idx_ai_feedback_created ON ai_feedback (created_at);
CREATE INDEX IF NOT EXISTS idx_ai_unanswered_created ON ai_unanswered (created_at);

-- Handy queries in the D1 console:
-- SELECT lower(question) q, COUNT(*) n FROM ai_unanswered GROUP BY q ORDER BY n DESC LIMIT 50;
-- SELECT created_at, reason, question, answer FROM ai_feedback WHERE rating='down' ORDER BY created_at DESC;
