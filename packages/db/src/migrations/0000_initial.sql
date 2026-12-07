CREATE TABLE IF NOT EXISTS allowed_channels (
  channel_id TEXT PRIMARY KEY,
  channel_name TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS bot_methods (
  method_id TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 1
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS processed_events (
  event_id TEXT PRIMARY KEY,
  processed_at TEXT NOT NULL
);
