-- ============================================================================
-- PGA (PGuidesA) - Phase 13: Weekly Personal Insights Schema & RLS Migration
-- Depends on 001_initial_schema.sql (uses public.set_updated_at()).
-- Safe to run idempotently in Supabase SQL Editor.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.weekly_insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  week_start date NOT NULL,
  week_end date NOT NULL,
  aggregated_stats jsonb NOT NULL DEFAULT '{}'::jsonb,
  report jsonb NOT NULL DEFAULT '{}'::jsonb,
  privacy_snapshot jsonb NOT NULL DEFAULT '{"includeMood": false, "includeJournal": false}'::jsonb,
  generation_source text NOT NULL DEFAULT 'gemini'
    CHECK (generation_source IN ('gemini', 'deterministic')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT weekly_insights_user_week_unique UNIQUE (user_id, week_start),
  CONSTRAINT weekly_insights_valid_range CHECK (week_end >= week_start)
);

CREATE INDEX IF NOT EXISTS idx_weekly_insights_user_week
  ON public.weekly_insights (user_id, week_start DESC);

DROP TRIGGER IF EXISTS trg_weekly_insights_updated_at ON public.weekly_insights;
CREATE TRIGGER trg_weekly_insights_updated_at
  BEFORE UPDATE ON public.weekly_insights
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.weekly_insights ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "weekly_insights_select_own" ON public.weekly_insights;
CREATE POLICY "weekly_insights_select_own" ON public.weekly_insights
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "weekly_insights_insert_own" ON public.weekly_insights;
CREATE POLICY "weekly_insights_insert_own" ON public.weekly_insights
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "weekly_insights_update_own" ON public.weekly_insights;
CREATE POLICY "weekly_insights_update_own" ON public.weekly_insights
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "weekly_insights_delete_own" ON public.weekly_insights;
CREATE POLICY "weekly_insights_delete_own" ON public.weekly_insights
  FOR DELETE USING (auth.uid() = user_id);

-- Explicit Role Grants (required for Supabase authenticated REST/PostgREST access)
REVOKE ALL ON TABLE public.weekly_insights FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.weekly_insights TO authenticated;
GRANT ALL ON TABLE public.weekly_insights TO service_role;
