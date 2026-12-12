import { generateWeeklyInsightsReport } from '../services/insightsAiService.js';

function isValidIsoDate(val) {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim());
}

function getPreviousWeekRange(weekStartIso) {
  const start = new Date(`${weekStartIso}T00:00:00.000Z`);
  const prevStart = new Date(start);
  prevStart.setUTCDate(prevStart.getUTCDate() - 7);
  const prevEnd = new Date(start);
  prevEnd.setUTCDate(prevEnd.getUTCDate() - 1);
  return {
    prevStart: prevStart.toISOString().slice(0, 10),
    prevEnd: prevEnd.toISOString().slice(0, 10),
  };
}

function inDateRange(dateOrTs, startIso, endIso) {
  if (!dateOrTs) return false;
  const iso = String(dateOrTs).slice(0, 10);
  return iso >= startIso && iso <= endIso;
}

export async function postGenerateWeeklyInsights(req, res, next) {
  try {
    const body = req.body || {};
    if (typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object.' });
    }

    const { weekStart, weekEnd, privacyPreferences = {}, clientFocusSessions = 0, clientPlannerSummary = null, forceDeterministic = false } = body;

    if (!isValidIsoDate(weekStart) || !isValidIsoDate(weekEnd) || weekEnd < weekStart) {
      return res.status(400).json({
        error: 'weekStart and weekEnd must be valid YYYY-MM-DD dates with weekEnd >= weekStart.',
      });
    }

    if (typeof privacyPreferences !== 'object' || Array.isArray(privacyPreferences)) {
      return res.status(400).json({ error: 'privacyPreferences must be an object.' });
    }

    const safePrivacy = {
      includeMood: privacyPreferences?.includeMood === true,
      includeJournal: privacyPreferences?.includeJournal === true,
    };

    const { prevStart, prevEnd } = getPreviousWeekRange(weekStart);

    // Core non-sensitive queries (RLS enforced for req.user.id)
    const coreQueries = [
      req.supabase
        .from('tasks')
        .select('id, completed, due_date, created_at, updated_at')
        .eq('user_id', req.user.id)
        .limit(200),
      req.supabase
        .from('goals')
        .select('id, completed, progress, created_at, updated_at')
        .eq('user_id', req.user.id)
        .limit(100),
      req.supabase
        .from('daily_reflections')
        .select('id, reflection_date, created_at')
        .eq('user_id', req.user.id)
        .gte('reflection_date', prevStart)
        .lte('reflection_date', weekEnd)
        .limit(60),
    ];

    // Mood and Journal queried ONLY when explicitly opted in
    const moodQuery = safePrivacy.includeMood
      ? req.supabase
          .from('mood_logs')
          .select('id, score, log_date, created_at')
          .eq('user_id', req.user.id)
          .gte('log_date', prevStart)
          .lte('log_date', weekEnd)
          .limit(60)
      : Promise.resolve({ data: [], error: null });

    const journalQuery = safePrivacy.includeJournal
      ? req.supabase
          .from('journal_entries')
          .select('id, created_at')
          .eq('user_id', req.user.id)
          .gte('created_at', `${prevStart}T00:00:00.000Z`)
          .lte('created_at', `${weekEnd}T23:59:59.999Z`)
          .limit(60)
      : Promise.resolve({ data: [], error: null });

    // Optional Phase 12 planner tables (resilient if SQL 002 hasn't been executed yet)
    const plannerItemsQuery = req.supabase
      .from('daily_plan_items')
      .select('id, status, created_at, plan_id')
      .eq('user_id', req.user.id)
      .gte('created_at', `${prevStart}T00:00:00.000Z`)
      .lte('created_at', `${weekEnd}T23:59:59.999Z`)
      .limit(200);

    const [tasksRes, goalsRes, reflectionsRes, moodRes, journalRes, plannerItemsRes] =
      await Promise.all([
        ...coreQueries,
        moodQuery,
        journalQuery,
        plannerItemsQuery,
      ]);

    if (tasksRes.error || goalsRes.error || reflectionsRes.error) {
      return res.status(502).json({ error: 'Unable to aggregate your activity metrics right now.' });
    }

    const tasks = tasksRes.data || [];
    const goals = goalsRes.data || [];
    const reflections = reflectionsRes.data || [];
    const moods = moodRes?.data || [];
    const journals = journalRes?.data || [];
    const plannerItems = plannerItemsRes?.error ? [] : plannerItemsRes?.data || [];

    const buildWindowStats = (sIso, eIso, fallbackPlanner = null, focusCount = 0) => {
      const windowTasks = tasks.filter(
        (t) =>
          inDateRange(t.updated_at || t.created_at, sIso, eIso) ||
          inDateRange(t.due_date, sIso, eIso)
      );
      const tasksCompleted = windowTasks.filter((t) => Boolean(t.completed)).length;
      const tasksPending = tasks.filter((t) => !t.completed).length;

      const activeGoals = goals.filter((g) => !g.completed).length;
      const goalsCompleted = goals.filter(
        (g) => Boolean(g.completed) && inDateRange(g.updated_at || g.created_at, sIso, eIso)
      ).length;
      const avgGoalProgress = goals.length
        ? Math.round(goals.reduce((acc, g) => acc + Number(g.progress || 0), 0) / goals.length)
        : 0;

      const reflectionsCount = reflections.filter((r) =>
        inDateRange(r.reflection_date || r.created_at, sIso, eIso)
      ).length;

      const windowPlanItems = plannerItems.filter((item) =>
        inDateRange(item.created_at, sIso, eIso)
      );

      let plannerTotal = windowPlanItems.length;
      let plannerCompleted = windowPlanItems.filter((item) => item.status === 'completed').length;

      if (plannerTotal === 0 && fallbackPlanner && typeof fallbackPlanner === 'object') {
        plannerTotal = Math.max(0, Math.min(200, Number(fallbackPlanner.total || 0)));
        plannerCompleted = Math.max(
          0,
          Math.min(plannerTotal, Number(fallbackPlanner.completed || 0))
        );
      }

      const windowMoods = safePrivacy.includeMood
        ? moods.filter((m) => inDateRange(m.log_date || m.created_at, sIso, eIso))
        : [];
      const avgMoodScore =
        safePrivacy.includeMood && windowMoods.length > 0
          ? Number(
              (
                windowMoods.reduce((sum, m) => sum + Number(m.score ?? 60), 0) /
                windowMoods.length
              ).toFixed(1)
            )
          : null;

      const journalCount = safePrivacy.includeJournal
        ? journals.filter((j) => inDateRange(j.created_at, sIso, eIso)).length
        : null;

      return {
        tasksCompleted,
        tasksPending,
        activeGoals,
        goalsCompleted,
        avgGoalProgress,
        reflectionsCount,
        plannerTotal,
        plannerCompleted,
        focusSessions: Math.max(0, Math.min(200, Number(focusCount || 0))),
        moodLogsCount: safePrivacy.includeMood ? windowMoods.length : null,
        avgMoodScore,
        journalCount,
      };
    };

    const currentStats = buildWindowStats(
      weekStart,
      weekEnd,
      clientPlannerSummary?.current,
      clientFocusSessions
    );
    const previousStats = buildWindowStats(
      prevStart,
      prevEnd,
      clientPlannerSummary?.previous,
      0
    );

    const result = await generateWeeklyInsightsReport({
      weekStart,
      weekEnd,
      stats: currentStats,
      previousStats,
      privacyPreferences: safePrivacy,
      forceDeterministic: forceDeterministic === true,
    });

    return res.status(200).json({
      weekStart,
      weekEnd,
      stats: currentStats,
      previousStats,
      ...result,
    });
  } catch (err) {
    return next(err);
  }
}
