CREATE TABLE IF NOT EXISTS registration_counters (
  level_id TEXT PRIMARY KEY,
  last_number INTEGER NOT NULL DEFAULT 0
);
