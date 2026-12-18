-- Zyro Client download analytics (D1 database bound as DB on the zyro-client Pages project).
-- Additive only: creates new tables and views; existing tables are untouched.
-- Applied to production on 2026-12-18. Re-running is safe (IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS download_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  platform TEXT NOT NULL,                 -- windows | appimage | deb | arch
  requested_version TEXT NOT NULL,        -- 'latest' or an explicit version in the URL
  version TEXT NOT NULL,                  -- version actually served
  outcome TEXT NOT NULL CHECK (outcome IN ('completed','incomplete','not_found')),
  bytes INTEGER NOT NULL DEFAULT 0,       -- bytes streamed before the request ended
  client TEXT NOT NULL CHECK (client IN ('browser','scoop','cli','bot','internal','other')),
  country TEXT,                           -- Cloudflare 2-letter country code, no finer location
  visitor_day TEXT                        -- daily-salted hash, approximate unique downloaders per day only
);

CREATE INDEX IF NOT EXISTS idx_download_events_created ON download_events (created_at);

-- Random salt per UTC day; rows older than one day are deleted by the download function.
CREATE TABLE IF NOT EXISTS analytics_salts (
  day TEXT PRIMARY KEY,
  salt TEXT NOT NULL
);

-- Completed downloads (the number that counts toward the 500 goal), excluding bots and internal checks.
CREATE VIEW IF NOT EXISTS v_downloads_total AS
SELECT COUNT(*) AS completed_downloads,
       MIN(created_at) AS first_download,
       MAX(created_at) AS last_download
FROM download_events
WHERE outcome = 'completed' AND client NOT IN ('bot','internal');

-- Per UTC day and platform: requests vs completed downloads, plus an estimate of unique downloaders.
CREATE VIEW IF NOT EXISTS v_downloads_daily AS
SELECT substr(created_at, 1, 10) AS day,
       platform,
       COUNT(*) AS requests,
       SUM(outcome = 'completed') AS completed,
       SUM(outcome = 'incomplete') AS incomplete,
       SUM(outcome = 'not_found') AS not_found,
       COUNT(DISTINCT CASE WHEN outcome = 'completed' THEN visitor_day END) AS approx_unique_downloaders
FROM download_events
WHERE client NOT IN ('bot','internal')
GROUP BY day, platform
ORDER BY day DESC, platform;

-- Completed downloads by channel (browser, Scoop, command line) and version.
CREATE VIEW IF NOT EXISTS v_downloads_by_source AS
SELECT version, platform, client, COUNT(*) AS completed
FROM download_events
WHERE outcome = 'completed' AND client NOT IN ('bot','internal')
GROUP BY version, platform, client
ORDER BY completed DESC;
