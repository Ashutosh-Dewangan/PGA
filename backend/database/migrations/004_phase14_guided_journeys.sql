-- ============================================================================
-- PGA (PGuidesA) - Phase 14: Guided Personal Journeys Schema & RLS Migration
-- Depends on 001_initial_schema.sql (uses public.set_updated_at()).
-- Safe to run idempotently in Supabase SQL Editor.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.user_journeys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  journey_id text NOT NULL CHECK (char_length(trim(journey_id)) > 0),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'paused', 'completed', 'abandoned')),
  current_day integer NOT NULL DEFAULT 1 CHECK (current_day >= 1),
  completed_days jsonb NOT NULL DEFAULT '[]'::jsonb,
  responses jsonb NOT NULL DEFAULT '{}'::jsonb,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Prevent accidental duplicate active or paused enrolments for the same journey
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_journeys_active_unique
  ON public.user_journeys (user_id, journey_id)
  WHERE status IN ('active', 'paused');

CREATE INDEX IF NOT EXISTS idx_user_journeys_user_updated
  ON public.user_journeys (user_id, updated_at DESC);

DROP TRIGGER IF EXISTS trg_user_journeys_updated_at ON public.user_journeys;
CREATE TRIGGER trg_user_journeys_updated_at
  BEFORE UPDATE ON public.user_journeys
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.user_journeys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_journeys_select_own" ON public.user_journeys;
CREATE POLICY "user_journeys_select_own" ON public.user_journeys
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_journeys_insert_own" ON public.user_journeys;
CREATE POLICY "user_journeys_insert_own" ON public.user_journeys
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_journeys_update_own" ON public.user_journeys;
CREATE POLICY "user_journeys_update_own" ON public.user_journeys
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_journeys_delete_own" ON public.user_journeys;
CREATE POLICY "user_journeys_delete_own" ON public.user_journeys
  FOR DELETE USING (auth.uid() = user_id);

-- Explicit Role Grants (required for Supabase authenticated REST/PostgREST access)
REVOKE ALL ON TABLE public.user_journeys FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_journeys TO authenticated;
GRANT ALL ON TABLE public.user_journeys TO service_role;
