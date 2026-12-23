CREATE TABLE IF NOT EXISTS competition_levels (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  fee_piasters INTEGER NOT NULL CHECK (fee_piasters >= 0),
  age_min INTEGER,
  age_max INTEGER,
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS registrations (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  competitor_name TEXT NOT NULL,
  guardian_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  village TEXT NOT NULL,
  age INTEGER,
  school_year TEXT NOT NULL DEFAULT '',
  level_id TEXT NOT NULL,
  level_name_snapshot TEXT NOT NULL,
  fee_piasters INTEGER NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('transfer', 'cash')),
  receipt_key TEXT,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'verified', 'rejected', 'cash_due', 'cash_received')),
  registration_status TEXT NOT NULL DEFAULT 'new' CHECK (registration_status IN ('new', 'under_review', 'accepted', 'declined')),
  review_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS registration_limits (
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_registrations_created ON registrations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_registrations_status ON registrations(registration_status, payment_status);
CREATE INDEX IF NOT EXISTS idx_registration_limits_ip_created ON registration_limits(ip_hash, created_at);

CREATE TABLE IF NOT EXISTS admin_login_limits (
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_admin_login_limits_ip_created ON admin_login_limits(ip_hash, created_at);

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
