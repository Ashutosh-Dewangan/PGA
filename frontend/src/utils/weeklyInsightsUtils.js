const DAY_SHORT_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toIsoDateLocal(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseIsoLocal(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/**
 * Returns { weekStart, weekEnd } aligned Monday -> Sunday for a given date/ISO string.
 */
export function getWeekBounds(dateOrIso = new Date()) {
  const d =
    typeof dateOrIso === 'string' ? parseIsoLocal(dateOrIso) : new Date(dateOrIso);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  const start = new Date(d);
  start.setDate(d.getDate() + diffToMon);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return {
    weekStart: toIsoDateLocal(start),
    weekEnd: toIsoDateLocal(end),
  };
}

export function shiftWeekBounds(weekStartIso, deltaWeeks = -1) {
  const d = parseIsoLocal(weekStartIso);
  d.setDate(d.getDate() + deltaWeeks * 7);
  return getWeekBounds(d);
}

export function listRecentWeeks(count = 6) {
  const current = getWeekBounds(new Date());
  const list = [];
  for (let i = 0; i < count; i += 1) {
    list.push(shiftWeekBounds(current.weekStart, -i));
  }
  return list;
}

function getDatesInWeek(weekStartIso) {
  const start = parseIsoLocal(weekStartIso);
  return DAY_SHORT_NAMES.map((label, idx) => {
    const d = new Date(start);
    d.setDate(start.getDate() + idx);
    return { label, date: toIsoDateLocal(d) };
  });
}

function inRange(dateOrTs, startIso, endIso) {
  if (!dateOrTs) return false;
  const iso = String(dateOrTs).slice(0, 10);
  return iso >= startIso && iso <= endIso;
}

export function computeWeeklyAggregates({
  weekStart,
  weekEnd,
  tasks = [],
  goals = [],
  dailyPlansByDate = {},
  journalEntries = [],
  reflections = [],
  moodEntries = [],
  activityLog = {},
  privacyPreferences = { includeMood: false, includeJournal: false },
}) {
  const includeMood = privacyPreferences?.includeMood === true;
  const includeJournal = privacyPreferences?.includeJournal === true;
  const days = getDatesInWeek(weekStart);

  // Tasks scoped to this week by updated/created/due date
  const weekTasks = tasks.filter(
    (t) =>
      inRange(t.updatedAt || t.createdAt, weekStart, weekEnd) ||
      inRange(t.dueDate, weekStart, weekEnd)
  );
  const tasksCompleted = weekTasks.filter((t) => Boolean(t.done)).length;
  const tasksPending = tasks.filter((t) => !t.done).length;

  // Goals summary
  const activeGoals = goals.filter((g) => !g.completed).length;
  const goalsCompleted = goals.filter(
    (g) => Boolean(g.completed) && inRange(g.updatedAt || g.createdAt, weekStart, weekEnd)
  ).length;
  const avgGoalProgress = goals.length
    ? Math.round(goals.reduce((sum, g) => sum + Number(g.progress || 0), 0) / goals.length)
    : 0;

  // Reflections in week
  const weekReflections = reflections.filter((r) =>
    inRange(r.date || r.createdAt, weekStart, weekEnd)
  );
  const reflectionsCount = weekReflections.length;

  // Daily planner stats in week
  let plannerTotal = 0;
  let plannerCompleted = 0;
  days.forEach(({ date }) => {
    const plan = dailyPlansByDate?.[date];
    if (plan && Array.isArray(plan.items)) {
      const actionable = plan.items.filter((i) => i.status !== 'skipped');
      plannerTotal += actionable.length;
      plannerCompleted += actionable.filter((i) => i.status === 'completed').length;
    }
  });

  // Focus sessions from current week indicator if today is in current week
  const currentBounds = getWeekBounds(new Date());
  const isCurrentWeek = currentBounds.weekStart === weekStart;
  const focusSessions = isCurrentWeek ? Number(activityLog?.focusSessions || 0) : 0;

  // Mood (opt-in only)
  const weekMoods = includeMood
    ? moodEntries.filter((m) => inRange(m.date || m.createdAt, weekStart, weekEnd))
    : [];
  const avgMoodScore =
    includeMood && weekMoods.length > 0
      ? Number(
          (
            weekMoods.reduce((sum, m) => sum + Number(m.score ?? 60), 0) / weekMoods.length
          ).toFixed(1)
        )
      : null;

  // Journal count (opt-in only)
  const journalCount = includeJournal
    ? journalEntries.filter((j) => inRange(j.createdAt || j.updatedAt, weekStart, weekEnd)).length
    : null;

  // Daily Mon-Sun breakdown for Recharts
  const dailyBreakdown = days.map(({ label, date }) => {
    const dayTasksDone = tasks.filter(
      (t) =>
        Boolean(t.done) &&
        String(t.updatedAt || t.createdAt || t.dueDate || '').slice(0, 10) === date
    ).length;

    const dayReflections = weekReflections.filter(
      (r) => String(r.date || r.createdAt || '').slice(0, 10) === date
    ).length;

    const plan = dailyPlansByDate?.[date];
    const planActionable = (plan?.items || []).filter((i) => i.status !== 'skipped');
    const dayPlannerPlanned = planActionable.length;
    const dayPlannerCompleted = planActionable.filter((i) => i.status === 'completed').length;

    const dayMoods = includeMood
      ? weekMoods.filter((m) => String(m.date || m.createdAt || '').slice(0, 10) === date)
      : [];
    const dayMoodAvg =
      includeMood && dayMoods.length > 0
        ? Number(
            (
              dayMoods.reduce((s, m) => s + Number(m.score ?? 60), 0) / dayMoods.length
            ).toFixed(1)
          )
        : null;

    return {
      day: label,
      date,
      tasksCompleted: dayTasksDone,
      reflections: dayReflections,
      plannerPlanned: dayPlannerPlanned,
      plannerCompleted: dayPlannerCompleted,
      ...(includeMood ? { moodScore: dayMoodAvg } : {}),
    };
  });

  const goalChartData = goals.slice(0, 6).map((g) => ({
    name: g.title.length > 16 ? `${g.title.slice(0, 14)}..` : g.title,
    progress: Number(g.progress || 0),
  }));

  const signalCount =
    (tasksCompleted > 0 || tasksPending > 0 ? 1 : 0) +
    (goals.length > 0 ? 1 : 0) +
    (plannerTotal > 0 ? 1 : 0) +
    (reflectionsCount > 0 ? 1 : 0) +
    (includeMood && weekMoods.length > 0 ? 1 : 0) +
    (includeJournal && journalCount > 0 ? 1 : 0);

  const dataStatus =
    signalCount === 0 ? 'empty' : signalCount <= 2 ? 'partial' : 'complete';

  return {
    weekStart,
    weekEnd,
    stats: {
      tasksCompleted,
      tasksPending,
      activeGoals,
      goalsCompleted,
      avgGoalProgress,
      reflectionsCount,
      plannerTotal,
      plannerCompleted,
      focusSessions,
      moodLogsCount: includeMood ? weekMoods.length : null,
      avgMoodScore,
      journalCount,
    },
    dailyBreakdown,
    goalChartData,
    dataStatus,
  };
}

export function buildClientDeterministicWeeklyInsights({
  weekStart,
  weekEnd,
  stats,
  previousStats,
  privacyPreferences,
}) {
  const includeMood = privacyPreferences?.includeMood === true;
  const includeJournal = privacyPreferences?.includeJournal === true;
  const hasAny =
    (stats?.tasksCompleted || 0) > 0 ||
    (stats?.tasksPending || 0) > 0 ||
    (stats?.plannerTotal || 0) > 0 ||
    (stats?.reflectionsCount || 0) > 0 ||
    (stats?.goalsCompleted || 0) > 0 ||
    (includeMood && (stats?.moodLogsCount || 0) > 0) ||
    (includeJournal && (stats?.journalCount || 0) > 0);

  if (!hasAny) {
    return {
      report: {
        wentWell: ['You kept space for a fresh start this week without pressure.'],
        achievements: ['No completed tasks or reflections were logged for this period yet.'],
        patterns: ['There is not enough recorded activity in this window to spot clear trends yet.'],
        improvements: ['Try logging just one or two realistic priorities in your Daily Planner tomorrow.'],
        nextWeekSuggestions: [
          'Break one goal into a 25-minute task.',
          'Add one short reflection at the end of two weekdays.',
        ],
        sufficiencyNote:
          'Insufficient activity data for this week: zero logged records reflect missing entries rather than negative outcomes.',
      },
      generationSource: 'deterministic',
      aiFallbackUsed: true,
      fallbackReason: 'Built using local privacy-respecting summary.',
    };
  }

  const wentWell = [];
  const achievements = [];
  const patterns = [];
  const improvements = [];
  const nextWeekSuggestions = [];

  if ((stats.tasksCompleted || 0) > 0) {
    wentWell.push(`Checked off ${stats.tasksCompleted} task(s) between ${weekStart} and ${weekEnd}.`);
    achievements.push(`${stats.tasksCompleted} task(s) completed`);
  }
  if ((stats.plannerTotal || 0) > 0) {
    wentWell.push(`Completed ${stats.plannerCompleted} of ${stats.plannerTotal} Daily Planner blocks.`);
  }
  if ((stats.reflectionsCount || 0) > 0) {
    wentWell.push(`Completed ${stats.reflectionsCount} daily reflection check-in(s).`);
  }
  if ((stats.goalsCompleted || 0) > 0) {
    achievements.push(`Finished ${stats.goalsCompleted} goal(s)`);
  }
  if (includeJournal && (stats.journalCount || 0) > 0) {
    wentWell.push(`Wrote ${stats.journalCount} private journal reflection(s) (shared via your opt-in).`);
  }
  if (includeMood && stats.avgMoodScore != null) {
    patterns.push(`Logged ${stats.moodLogsCount} mood check-in(s) with an average score of ${stats.avgMoodScore}/100.`);
  }

  if (previousStats) {
    const diff = (stats.tasksCompleted || 0) - (previousStats.tasksCompleted || 0);
    if (diff > 0) {
      patterns.push(`You completed ${diff} more task(s) than the previous week.`);
    } else if (diff < 0) {
      patterns.push(`Task completions dipped by ${Math.abs(diff)} compared to last week.`);
    }
  }

  if ((stats.tasksPending || 0) > 0) {
    improvements.push(`${stats.tasksPending} task(s) are still pending — trim to top 2 per day.`);
  }
  if ((stats.reflectionsCount || 0) === 0) {
    improvements.push('No daily reflections were logged in this week; a brief evening note helps track momentum.');
  }

  nextWeekSuggestions.push('Schedule your highest-priority block before noon in the Daily Planner.');
  nextWeekSuggestions.push('Keep buffer breaks between sessions so pacing stays sustainable.');

  const withheldNotes = [];
  if (!includeMood) withheldNotes.push('mood logs (private by default)');
  if (!includeJournal) withheldNotes.push('journal entries (private by default)');

  return {
    report: {
      wentWell: wentWell.length ? wentWell : ['Consistent steady engagement with your workspace.'],
      achievements: achievements.length ? achievements : ['Building momentum step by step.'],
      patterns: patterns.length ? patterns : ['Data covers only a subset of days; keep logging gently to reveal weekly rhythms.'],
      improvements: improvements.length ? improvements : ['Protect your current sustainable pacing.'],
      nextWeekSuggestions,
      sufficiencyNote: withheldNotes.length
        ? `Summary excludes ${withheldNotes.join(' and ')} based on your privacy settings.`
        : 'Summary generated strictly from your opted-in weekly activity aggregates.',
    },
    generationSource: 'deterministic',
    aiFallbackUsed: true,
    fallbackReason: 'Built using local privacy-respecting summary.',
  };
}
