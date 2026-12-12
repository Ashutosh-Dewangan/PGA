import { generateGeminiResponse } from './geminiClient.js';

export function buildDeterministicWeeklyReport({
  weekStart,
  weekEnd,
  stats,
  previousStats,
  privacyPreferences,
}) {
  const includeMood = privacyPreferences?.includeMood === true;
  const includeJournal = privacyPreferences?.includeJournal === true;

  const tasksCompleted = Number(stats?.tasksCompleted || 0);
  const tasksPending = Number(stats?.tasksPending || 0);
  const plannerCompleted = Number(stats?.plannerCompleted || 0);
  const plannerTotal = Number(stats?.plannerTotal || 0);
  const goalsCompleted = Number(stats?.goalsCompleted || 0);
  const activeGoals = Number(stats?.activeGoals || 0);
  const reflectionsCount = Number(stats?.reflectionsCount || 0);
  const focusSessions = Number(stats?.focusSessions || 0);

  const hasAnyActivity =
    tasksCompleted > 0 ||
    tasksPending > 0 ||
    plannerTotal > 0 ||
    reflectionsCount > 0 ||
    goalsCompleted > 0 ||
    (includeMood && (stats?.moodLogsCount || 0) > 0) ||
    (includeJournal && (stats?.journalCount || 0) > 0);

  const wentWell = [];
  const achievements = [];
  const patterns = [];
  const improvements = [];
  const nextWeekSuggestions = [];

  if (!hasAnyActivity) {
    return {
      report: {
        wentWell: ['You created a clean space for your week — even opening PGA to check in counts.'],
        achievements: ['No completed tasks or reflections were logged during this reporting period yet.'],
        patterns: [
          'Not enough activity has been recorded in this week to identify clear behavioural trends.',
        ],
        improvements: [
          'Start with one tiny, low-friction action such as adding two short tasks or completing a 2-minute daily reflection.',
        ],
        nextWeekSuggestions: [
          'Pick one small priority task per day in the Daily Planner.',
          'Try a brief evening reflection in My Space on 2 or 3 days next week.',
        ],
        sufficiencyNote:
          'Limited data available: most metrics in this reporting week have zero logged records rather than negative outcomes.',
      },
      generationSource: 'deterministic',
    };
  }

  if (tasksCompleted > 0) {
    wentWell.push(`Completed ${tasksCompleted} task(s) during ${weekStart} to ${weekEnd}.`);
    achievements.push(`${tasksCompleted} task(s) checked off`);
  }
  if (plannerTotal > 0) {
    wentWell.push(
      `Scheduled ${plannerTotal} Daily Planner block(s) and completed ${plannerCompleted}.`
    );
  }
  if (reflectionsCount > 0) {
    wentWell.push(`Logged ${reflectionsCount} daily reflection check-in(s) in My Space.`);
    achievements.push(`${reflectionsCount} reflection check-in(s) saved`);
  }
  if (goalsCompleted > 0) {
    achievements.push(`${goalsCompleted} goal(s) marked completed`);
  }
  if (focusSessions > 0) {
    achievements.push(`${focusSessions} focus session(s) recorded`);
  }
  if (wentWell.length === 0) {
    wentWell.push('You kept active tasks or goals tracked cleanly across the week.');
  }
  if (achievements.length === 0) {
    achievements.push(`${activeGoals} active goal(s) currently tracked`);
  }

  if (previousStats) {
    const prevTasks = Number(previousStats.tasksCompleted || 0);
    const diff = tasksCompleted - prevTasks;
    if (diff > 0) {
      patterns.push(
        `Task completions rose by ${diff} compared to the previous week (${prevTasks} -> ${tasksCompleted}).`
      );
    } else if (diff < 0) {
      patterns.push(
        `Task completions were ${Math.abs(diff)} lower than the previous week (${prevTasks} -> ${tasksCompleted}).`
      );
    } else {
      patterns.push(`Task completions stayed steady at ${tasksCompleted} compared to last week.`);
    }
  }

  if (includeMood) {
    if ((stats?.moodLogsCount || 0) > 0 && stats?.avgMoodScore != null) {
      patterns.push(
        `Based on ${stats.moodLogsCount} permitted mood log(s), average self-reported mood score was ${stats.avgMoodScore}/100.`
      );
    } else {
      patterns.push('Mood sharing is enabled, with no mood logs recorded inside this week.');
    }
  } else {
    patterns.push('Mood trends remain private and excluded per your privacy settings.');
  }

  if (includeJournal) {
    if ((stats?.journalCount || 0) > 0) {
      patterns.push(`Permitted private journal activity: ${stats.journalCount} entry/entries saved.`);
    } else {
      patterns.push('Journal inclusion is enabled, with no entries recorded inside this week.');
    }
  } else {
    patterns.push('Private journal entries remain private and excluded per your privacy settings.');
  }

  if (tasksPending > 0) {
    improvements.push(
      `${tasksPending} pending task(s) remain — trimming or re-sizing the two oldest items in the Daily Planner could lower friction.`
    );
  } else {
    improvements.push('Consider scheduling deliberate recovery breaks alongside your work blocks.');
  }

  if (plannerTotal > 0 && plannerCompleted < plannerTotal) {
    improvements.push(
      'Some planned time blocks stayed unfinished; leaving an extra 15-minute buffer between blocks can make daily plans more realistic.'
    );
  }

  nextWeekSuggestions.push(
    'Review your top 1–2 active goals on Monday and schedule realistic 30–45 minute blocks in the Daily Planner.'
  );
  nextWeekSuggestions.push(
    'Use Take a Break breathing or Pomodoro blocks between demanding study or work sessions.'
  );

  const missingCategories = [];
  if (focusSessions === 0) missingCategories.push('focus sessions');
  if (includeMood && (stats?.moodLogsCount || 0) === 0) missingCategories.push('mood logs');

  return {
    report: {
      wentWell,
      achievements,
      patterns,
      improvements,
      nextWeekSuggestions,
      sufficiencyNote:
        missingCategories.length > 0
          ? `Note: ${missingCategories.join(' and ')} had no recorded data for this week (distinct from zero achievement).`
          : 'Aggregated directly from your PGA activity logs for this week.',
    },
    generationSource: 'deterministic',
  };
}

export async function generateWeeklyInsightsReport({
  weekStart,
  weekEnd,
  stats,
  previousStats = null,
  privacyPreferences = { includeMood: false, includeJournal: false },
  forceDeterministic = false,
}) {
  const safePrivacy = {
    includeMood: privacyPreferences?.includeMood === true,
    includeJournal: privacyPreferences?.includeJournal === true,
  };

  // Strip mood/journal fields if user did not explicitly opt in
  const sanitizedStats = {
    tasksCompleted: Number(stats?.tasksCompleted || 0),
    tasksPending: Number(stats?.tasksPending || 0),
    activeGoals: Number(stats?.activeGoals || 0),
    goalsCompleted: Number(stats?.goalsCompleted || 0),
    avgGoalProgress: Number(stats?.avgGoalProgress || 0),
    reflectionsCount: Number(stats?.reflectionsCount || 0),
    plannerTotal: Number(stats?.plannerTotal || 0),
    plannerCompleted: Number(stats?.plannerCompleted || 0),
    focusSessions: Number(stats?.focusSessions || 0),
    moodLogsCount: safePrivacy.includeMood ? Number(stats?.moodLogsCount || 0) : null,
    avgMoodScore:
      safePrivacy.includeMood && stats?.avgMoodScore != null
        ? Number(stats.avgMoodScore)
        : null,
    journalCount: safePrivacy.includeJournal ? Number(stats?.journalCount || 0) : null,
  };

  const fallback = buildDeterministicWeeklyReport({
    weekStart,
    weekEnd,
    stats: sanitizedStats,
    previousStats,
    privacyPreferences: safePrivacy,
  });

  if (forceDeterministic) {
    return { ...fallback, aiFallbackUsed: false, privacyApplied: safePrivacy };
  }

  const systemInstruction = `You generate warm, grounded Weekly Personal Insights for PGA (PGuidesA).
Strict Rules:
- Base EVERY observation strictly on the provided aggregated numbers. NEVER invent statistics.
- Distinguish missing/withheld data (null) from zero activity.
- NEVER make medical, clinical, or psychological diagnoses.
- NEVER use guilt-inducing or judgmental language.
- If insufficient data was recorded, state that gently and honestly.
- Return valid JSON ONLY with keys:
  "wentWell": string[],
  "achievements": string[],
  "patterns": string[],
  "improvements": string[],
  "nextWeekSuggestions": string[],
  "sufficiencyNote": string`;

  const promptPayload = {
    reportingWeek: { weekStart, weekEnd },
    privacyOptIns: safePrivacy,
    currentWeekAggregates: sanitizedStats,
    previousWeekAggregates: previousStats || null,
  };

  try {
    const { data } = await generateGeminiResponse({
      systemInstruction,
      prompt: JSON.stringify(promptPayload),
      expectJson: true,
      stageLabel: 'Weekly Insights',
      maxOutputTokens: 1500,
      temperature: 0.45,
    });

    const toStringArray = (val, defaultArr) =>
      Array.isArray(val) && val.length > 0
        ? val.slice(0, 5).map((s) => String(s).trim()).filter(Boolean)
        : defaultArr;

    return {
      report: {
        wentWell: toStringArray(data?.wentWell, fallback.report.wentWell),
        achievements: toStringArray(data?.achievements, fallback.report.achievements),
        patterns: toStringArray(data?.patterns, fallback.report.patterns),
        improvements: toStringArray(data?.improvements, fallback.report.improvements),
        nextWeekSuggestions: toStringArray(
          data?.nextWeekSuggestions,
          fallback.report.nextWeekSuggestions
        ),
        sufficiencyNote:
          typeof data?.sufficiencyNote === 'string' && data.sufficiencyNote.trim()
            ? data.sufficiencyNote.trim().slice(0, 350)
            : fallback.report.sufficiencyNote,
      },
      generationSource: 'gemini',
      aiFallbackUsed: false,
      privacyApplied: safePrivacy,
    };
  } catch (err) {
    return {
      ...fallback,
      aiFallbackUsed: true,
      fallbackReason: err?.message || 'AI insights unavailable; generated deterministic summary.',
      privacyApplied: safePrivacy,
    };
  }
}
