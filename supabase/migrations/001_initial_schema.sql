-- Shutter Studio — Initial Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── Artworks ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS artworks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_name TEXT NOT NULL,
  prompt TEXT NOT NULL,
  display_description TEXT,
  prompt_language TEXT DEFAULT 'en',
  detected_style TEXT DEFAULT 'cinematic',
  image_url TEXT NOT NULL,
  thumbnail_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'generating', 'completed', 'failed', 'moderated', 'hidden')),
  is_pinned BOOLEAN DEFAULT FALSE,
  is_hidden BOOLEAN DEFAULT FALSE,
  position_x FLOAT DEFAULT 0,
  position_y FLOAT DEFAULT 0,
  position_z FLOAT DEFAULT 0,
  scale FLOAT DEFAULT 1.0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Generation Queue ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS generation_queue (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  artwork_id UUID REFERENCES artworks(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  prompt TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'processing', 'completed', 'failed', 'cancelled')),
  priority INT DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

-- ─── Event Settings ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS event_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key TEXT UNIQUE NOT NULL,
  value JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Activity Log ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS activity_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  details JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Indexes ──────────────────────────────────────────────
CREATE INDEX idx_artworks_status ON artworks(status);
CREATE INDEX idx_artworks_created ON artworks(created_at DESC);
CREATE INDEX idx_artworks_pinned ON artworks(is_pinned) WHERE is_pinned = TRUE;
CREATE INDEX idx_artworks_visible ON artworks(is_hidden, status) WHERE is_hidden = FALSE;
CREATE INDEX idx_queue_status ON generation_queue(status);
CREATE INDEX idx_queue_created ON generation_queue(created_at ASC);
CREATE INDEX idx_activity_created ON activity_log(created_at DESC);

-- ─── Updated_at trigger ─────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER artworks_updated_at
  BEFORE UPDATE ON artworks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER event_settings_updated_at
  BEFORE UPDATE ON event_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─── Default settings ───────────────────────────────────────
INSERT INTO event_settings (key, value) VALUES
  ('generations_paused', 'false'),
  ('max_queue_size', '100'),
  ('display_theme', '"purple"'),
  ('ambient_sound_enabled', 'true'),
  ('moderation_enabled', 'true')
ON CONFLICT (key) DO NOTHING;

-- ─── Realtime ───────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE artworks;
ALTER PUBLICATION supabase_realtime ADD TABLE generation_queue;
ALTER PUBLICATION supabase_realtime ADD TABLE event_settings;

-- ─── Row Level Security ─────────────────────────────────────
ALTER TABLE artworks ENABLE ROW LEVEL SECURITY;
ALTER TABLE generation_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

-- Public read for visible artworks
CREATE POLICY "Public can view visible artworks"
  ON artworks FOR SELECT
  USING (is_hidden = FALSE AND status = 'completed');

-- Public insert for new artworks
CREATE POLICY "Public can create artworks"
  ON artworks FOR INSERT
  WITH CHECK (true);

-- Public read queue status
CREATE POLICY "Public can view queue"
  ON generation_queue FOR SELECT
  USING (true);

-- Public read settings
CREATE POLICY "Public can view settings"
  ON event_settings FOR SELECT
  USING (true);

-- Service role has full access (handled by service key)
