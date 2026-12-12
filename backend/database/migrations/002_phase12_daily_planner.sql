-- ============================================================================
-- PGA (PGuidesA) - Phase 12: AI Daily Planner Schema & RLS Migration
-- Depends on 001_initial_schema.sql (uses public.set_updated_at(), tasks, goals).
-- Safe to run idempotently in Supabase SQL Editor.
-- ============================================================================

-- 1. daily_plans (One plan record per user per calendar date)
CREATE TABLE IF NOT EXISTS public.daily_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_date date NOT NULL DEFAULT CURRENT_DATE,
  available_hours numeric(4,2) NOT NULL DEFAULT 6
    CHECK (available_hours > 0 AND available_hours <= 24),
  start_time text NOT NULL DEFAULT '09:00'
    CHECK (start_time ~ '^\d{2}:\d{2}$'),
  end_time text NOT NULL DEFAULT '18:00'
    CHECK (end_time ~ '^\d{2}:\d{2}$'),
  commitments jsonb NOT NULL DEFAULT '[]'::jsonb,
  preferences text NOT NULL DEFAULT '',
  summary text NOT NULL DEFAULT '',
  generation_source text NOT NULL DEFAULT 'deterministic'
    CHECK (generation_source IN ('gemini', 'deterministic', 'manual')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT daily_plans_user_date_unique UNIQUE (user_id, plan_date)
);

-- 2. daily_plan_items (Ordered time-slotted activities referencing tasks/goals without duplicating records)
CREATE TABLE IF NOT EXISTS public.daily_plan_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.daily_plans(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  goal_id uuid REFERENCES public.goals(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(trim(title)) > 0),
  start_time text NOT NULL CHECK (start_time ~ '^\d{2}:\d{2}$'),
  end_time text NOT NULL CHECK (end_time ~ '^\d{2}:\d{2}$'),
  duration_minutes integer NOT NULL DEFAULT 30
    CHECK (duration_minutes > 0 AND duration_minutes <= 720),
  category text NOT NULL DEFAULT 'task'
    CHECK (category IN ('task', 'goal', 'break', 'commitment', 'custom')),
  priority text NOT NULL DEFAULT 'Medium'
    CHECK (priority IN ('High', 'Medium', 'Low')),
  rationale text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'completed', 'skipped')),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Indexes
CREATE INDEX IF NOT EXISTS idx_daily_plans_user_date
  ON public.daily_plans (user_id, plan_date DESC);

CREATE INDEX IF NOT EXISTS idx_daily_plan_items_plan_order
  ON public.daily_plan_items (plan_id, sort_order ASC, start_time ASC);

CREATE INDEX IF NOT EXISTS idx_daily_plan_items_user
  ON public.daily_plan_items (user_id);

-- 4. Updated_at triggers
DROP TRIGGER IF EXISTS trg_daily_plans_updated_at ON public.daily_plans;
CREATE TRIGGER trg_daily_plans_updated_at
  BEFORE UPDATE ON public.daily_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_daily_plan_items_updated_at ON public.daily_plan_items;
CREATE TRIGGER trg_daily_plan_items_updated_at
  BEFORE UPDATE ON public.daily_plan_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Row Level Security (RLS)
ALTER TABLE public.daily_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_plan_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "daily_plans_select_own" ON public.daily_plans;
CREATE POLICY "daily_plans_select_own" ON public.daily_plans
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_plans_insert_own" ON public.daily_plans;
CREATE POLICY "daily_plans_insert_own" ON public.daily_plans
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_plans_update_own" ON public.daily_plans;
CREATE POLICY "daily_plans_update_own" ON public.daily_plans
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_plans_delete_own" ON public.daily_plans;
CREATE POLICY "daily_plans_delete_own" ON public.daily_plans
  FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_plan_items_select_own" ON public.daily_plan_items;
CREATE POLICY "daily_plan_items_select_own" ON public.daily_plan_items
  FOR SELECT USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.daily_plans p
      WHERE p.id = plan_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "daily_plan_items_insert_own" ON public.daily_plan_items;
CREATE POLICY "daily_plan_items_insert_own" ON public.daily_plan_items
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.daily_plans p
      WHERE p.id = plan_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "daily_plan_items_update_own" ON public.daily_plan_items;
CREATE POLICY "daily_plan_items_update_own" ON public.daily_plan_items
  FOR UPDATE USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.daily_plans p
      WHERE p.id = plan_id AND p.user_id = auth.uid()
    )
  ) WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.daily_plans p
      WHERE p.id = plan_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "daily_plan_items_delete_own" ON public.daily_plan_items;
CREATE POLICY "daily_plan_items_delete_own" ON public.daily_plan_items
  FOR DELETE USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.daily_plans p
      WHERE p.id = plan_id AND p.user_id = auth.uid()
    )
  );

-- 6. Explicit Role Grants (required for Supabase authenticated REST/PostgREST access)
REVOKE ALL ON TABLE public.daily_plans FROM anon;
REVOKE ALL ON TABLE public.daily_plan_items FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.daily_plans TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.daily_plan_items TO authenticated;
GRANT ALL ON TABLE public.daily_plans TO service_role;
GRANT ALL ON TABLE public.daily_plan_items TO service_role;
