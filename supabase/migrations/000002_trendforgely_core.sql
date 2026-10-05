-- TrendForgely core schema: projects, assets, payments, credits, usage, newsletter.
-- Also fixes security gaps from 000001 (missing RLS, public exports bucket,
-- missing profile trigger, trend upsert constraint).

-- ─────────────────────────────────────────────────────────────
-- 1. Fixes to the initial schema
-- ─────────────────────────────────────────────────────────────

-- Trends: unique per topic + region so the scraper can upsert.
ALTER TABLE trending_topics ADD COLUMN IF NOT EXISTS region TEXT NOT NULL DEFAULT 'US';
ALTER TABLE trending_topics ADD COLUMN IF NOT EXISTS kind TEXT CHECK (kind IN ('search', 'video', 'news', 'social'));
ALTER TABLE trending_topics ADD COLUMN IF NOT EXISTS url TEXT;
ALTER TABLE trending_topics ADD COLUMN IF NOT EXISTS searches BIGINT;
ALTER TABLE trending_topics ADD COLUMN IF NOT EXISTS views BIGINT;
CREATE UNIQUE INDEX IF NOT EXISTS uq_trending_topic_region ON trending_topics (topic, region);

-- RLS: trends and tags are public read-only; only the service role writes.
ALTER TABLE trending_topics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read trends" ON trending_topics FOR SELECT USING (true);

ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read tags" ON tags FOR SELECT USING (true);

ALTER TABLE content_tags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage their content tags" ON content_tags FOR ALL
  USING (EXISTS (SELECT 1 FROM content c WHERE c.id = content_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM content c WHERE c.id = content_id AND c.user_id = auth.uid()));

-- Plans now match lib/plans.ts.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_subscription_tier_check;
ALTER TABLE users ALTER COLUMN subscription_tier SET DEFAULT 'free';
ALTER TABLE users ADD CONSTRAINT users_subscription_tier_check
  CHECK (subscription_tier IN ('free', 'pro', 'studio'));
ALTER TABLE users ADD COLUMN IF NOT EXISTS region TEXT DEFAULT 'US';

-- Create a profile row automatically when someone signs up.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  base TEXT := lower(regexp_replace(split_part(NEW.email, '@', 1), '[^a-z0-9_]', '', 'gi'));
BEGIN
  INSERT INTO public.users (id, email, username, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    -- unique username: email prefix + short id
    coalesce(nullif(base, ''), 'creator') || '_' || substr(NEW.id::text, 1, 6),
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─────────────────────────────────────────────────────────────
-- 2. Projects (what the Studio creates)
-- ─────────────────────────────────────────────────────────────

CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  tone TEXT NOT NULL DEFAULT 'Conversational',
  instructions TEXT NOT NULL DEFAULT '',
  platforms TEXT[] NOT NULL DEFAULT '{}',
  aspect TEXT NOT NULL DEFAULT '9:16' CHECK (aspect IN ('9:16', '1:1', '16:9')),
  insights JSONB,                -- { score, bestUploadTime, tags[] }
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'exported')),
  exported_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_projects_user ON projects (user_id, updated_at DESC);
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own projects" ON projects FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users create own projects" ON projects FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own projects" ON projects FOR UPDATE
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own projects" ON projects FOR DELETE USING (auth.uid() = user_id);

-- Users can edit their projects but can't mark them exported (= paid) themselves.
-- Only export_project() (below) or the service role may change status.
CREATE OR REPLACE FUNCTION public.guard_project_status()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status
     OR NEW.exported_at IS DISTINCT FROM OLD.exported_at THEN
    IF coalesce(current_setting('tf.allow_export', true), '') <> 'on'
       AND coalesce(auth.role(), '') <> 'service_role' THEN
      RAISE EXCEPTION 'Export status can only be changed after payment';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER guard_project_status BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION public.guard_project_status();

-- One row per platform text.
CREATE TABLE project_texts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('youtube', 'tiktok', 'instagram', 'twitter', 'blog', 'podcast', 'linkedin', 'facebook')),
  body TEXT NOT NULL DEFAULT '',
  max_chars INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, platform)
);
CREATE TRIGGER update_project_texts_updated_at BEFORE UPDATE ON project_texts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE project_texts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage project texts" ON project_texts FOR ALL
  USING (EXISTS (SELECT 1 FROM projects p WHERE p.id = project_id AND p.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM projects p WHERE p.id = project_id AND p.user_id = auth.uid()));

-- Files: thumbnail, art variations, videos. The file itself lives in Storage.
CREATE TABLE assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('thumbnail', 'art', 'video')),
  style TEXT,                    -- kawaii / realistic / minimalist / bold
  storage_path TEXT NOT NULL,    -- path inside the 'assets' bucket
  mime_type TEXT NOT NULL,
  bytes INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_assets_project ON assets (project_id);

ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own assets" ON assets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users add own assets" ON assets FOR INSERT
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM projects p WHERE p.id = project_id AND p.user_id = auth.uid()));
CREATE POLICY "Users delete own assets" ON assets FOR DELETE USING (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────
-- 3. Money: one-time purchases + export credits
-- ─────────────────────────────────────────────────────────────

-- One row per completed Stripe checkout. Written only by the server (webhook).
CREATE TABLE purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL CHECK (plan_id IN ('single', 'pack', 'pro', 'studio')),
  stripe_session_id TEXT UNIQUE NOT NULL,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'usd',
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_purchases_user ON purchases (user_id, created_at DESC);

ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own purchases" ON purchases FOR SELECT USING (auth.uid() = user_id);

-- Export credits (Single Forge = 1, Creator Pack = 5). Server-only writes.
CREATE TABLE credits (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER update_credits_updated_at BEFORE UPDATE ON credits
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE credits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own credits" ON credits FOR SELECT USING (auth.uid() = user_id);

-- Spend one credit to export a project (or free if the user has an active subscription).
-- Called from the server with the user's session; runs atomically.
CREATE OR REPLACE FUNCTION public.export_project(p_project UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  has_sub BOOLEAN;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF NOT EXISTS (SELECT 1 FROM projects WHERE id = p_project AND user_id = uid) THEN
    RAISE EXCEPTION 'Project not found';
  END IF;
  -- Already exported: downloading again is free.
  IF EXISTS (SELECT 1 FROM projects WHERE id = p_project AND status = 'exported') THEN RETURN TRUE; END IF;

  SELECT EXISTS (
    SELECT 1 FROM subscriptions
    WHERE user_id = uid AND status IN ('active', 'trialing') AND current_period_end > NOW()
  ) INTO has_sub;

  IF NOT has_sub THEN
    UPDATE credits SET balance = balance - 1 WHERE user_id = uid AND balance > 0;
    IF NOT FOUND THEN RETURN FALSE; END IF;
  END IF;

  PERFORM set_config('tf.allow_export', 'on', true);  -- transaction-local, lets the guard trigger pass
  UPDATE projects SET status = 'exported', exported_at = NOW() WHERE id = p_project;
  RETURN TRUE;
END;
$$;

-- ─────────────────────────────────────────────────────────────
-- 4. Free-tier usage limits
-- ─────────────────────────────────────────────────────────────

CREATE TABLE usage_events (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  ip TEXT,                       -- for signed-out visitors
  action TEXT NOT NULL CHECK (action IN ('text', 'image', 'insights', 'video')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_usage_user_time ON usage_events (user_id, action, created_at DESC);
CREATE INDEX idx_usage_ip_time ON usage_events (ip, action, created_at DESC);

ALTER TABLE usage_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own usage" ON usage_events FOR SELECT USING (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────
-- 5. Newsletter (footer "weekly trend digest")
-- ─────────────────────────────────────────────────────────────

CREATE TABLE newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  region TEXT,
  confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  unsubscribed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- Inserts go through a server route (service role); nobody can list emails.
ALTER TABLE newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- ─────────────────────────────────────────────────────────────
-- 6. Storage: private files, owners only
-- ─────────────────────────────────────────────────────────────

-- Paid files must not be public. Downloads use short-lived signed URLs.
UPDATE storage.buckets SET public = FALSE WHERE id IN ('exports', 'content-media');
INSERT INTO storage.buckets (id, name, public) VALUES ('assets', 'assets', FALSE)
ON CONFLICT (id) DO UPDATE SET public = FALSE;

-- Files are stored under "<user_id>/<project_id>/<file>".
CREATE POLICY "Users read own files" ON storage.objects FOR SELECT
  USING (bucket_id IN ('assets', 'exports') AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users upload own files" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'assets' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users delete own files" ON storage.objects FOR DELETE
  USING (bucket_id = 'assets' AND (storage.foldername(name))[1] = auth.uid()::text);
