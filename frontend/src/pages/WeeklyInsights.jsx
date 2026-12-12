import { useState, useMemo } from 'react';
import {
  BarChart3,
  Shield,
  Sparkles,
  RefreshCw,
  CalendarRange,
  CheckCircle2,
  TrendingUp,
  BookOpen,
  HeartPulse,
  Compass,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useAppData, useAuth } from '../hooks/useAppContexts';
import { formatDate } from '../utils/dateUtils';
import {
  computeWeeklyAggregates,
  getWeekBounds,
  listRecentWeeks,
  shiftWeekBounds,
} from '../utils/weeklyInsightsUtils';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

const REPORT_SECTIONS = [
  {
    key: 'wentWell',
    title: 'What Went Well',
    accent: 'border-l-4 border-l-[#8ED1A8]',
  },
  {
    key: 'achievements',
    title: 'Key Achievements',
    accent: 'border-l-4 border-l-[#C8A8E9]',
  },
  {
    key: 'patterns',
    title: 'Observed Weekly Patterns',
    accent: 'border-l-4 border-l-[#C3C7F4]',
  },
  {
    key: 'improvements',
    title: 'Gentle Areas to Adjust',
    accent: 'border-l-4 border-l-[#F6BCBA]',
  },
  {
    key: 'nextWeekSuggestions',
    title: 'Suggestions for Next Week',
    accent: 'border-l-4 border-l-[#E3AADD]',
  },
];

function WeeklyInsights() {
  const { accessToken } = useAuth();
  const {
    tasks,
    goals,
    dailyPlansByDate,
    journalEntries,
    reflections,
    moodEntries,
    activityLog,
    weeklyInsightsReports,
    weeklyInsightsLoading,
    weeklyInsightsError,
    weeklyInsightsStorageMode,
    insightsPrivacyPrefs,
    setInsightsPrivacyPrefs,
    generateWeeklyInsightForWeek,
  } = useAppData();

  const recentWeeks = useMemo(() => listRecentWeeks(6), []);
  const [selectedWeekStart, setSelectedWeekStart] = useState(
    () => recentWeeks[0]?.weekStart || getWeekBounds().weekStart
  );
  const selectedBounds = useMemo(
    () =>
      recentWeeks.find((w) => w.weekStart === selectedWeekStart) ||
      getWeekBounds(selectedWeekStart),
    [recentWeeks, selectedWeekStart]
  );

  const defaultPrev = useMemo(
    () => shiftWeekBounds(selectedBounds.weekStart, -1),
    [selectedBounds.weekStart]
  );
  const [compareWeekStart, setCompareWeekStart] = useState(defaultPrev.weekStart);

  const compareBounds = useMemo(() => {
    const chosen = recentWeeks.find((w) => w.weekStart === compareWeekStart);
    return chosen || defaultPrev;
  }, [recentWeeks, compareWeekStart, defaultPrev]);

  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState('');
  const [localError, setLocalError] = useState('');

  const currentAggregates = useMemo(
    () =>
      computeWeeklyAggregates({
        weekStart: selectedBounds.weekStart,
        weekEnd: selectedBounds.weekEnd,
        tasks,
        goals,
        dailyPlansByDate,
        journalEntries,
        reflections,
        moodEntries,
        activityLog,
        privacyPreferences: insightsPrivacyPrefs,
      }),
    [
      selectedBounds,
      tasks,
      goals,
      dailyPlansByDate,
      journalEntries,
      reflections,
      moodEntries,
      activityLog,
      insightsPrivacyPrefs,
    ]
  );

  const comparisonAggregates = useMemo(
    () =>
      computeWeeklyAggregates({
        weekStart: compareBounds.weekStart,
        weekEnd: compareBounds.weekEnd,
        tasks,
        goals,
        dailyPlansByDate,
        journalEntries,
        reflections,
        moodEntries,
        activityLog,
        privacyPreferences: insightsPrivacyPrefs,
      }),
    [
      compareBounds,
      tasks,
      goals,
      dailyPlansByDate,
      journalEntries,
      reflections,
      moodEntries,
      activityLog,
      insightsPrivacyPrefs,
    ]
  );

  const savedReportForSelectedWeek = useMemo(
    () =>
      weeklyInsightsReports.find((r) => r.weekStart === selectedBounds.weekStart) ||
      null,
    [weeklyInsightsReports, selectedBounds.weekStart]
  );

  const comparisonChartData = useMemo(
    () => [
      {
        metric: 'Tasks Done',
        selected: currentAggregates.stats.tasksCompleted,
        compared: comparisonAggregates.stats.tasksCompleted,
      },
      {
        metric: 'Planner Done',
        selected: currentAggregates.stats.plannerCompleted,
        compared: comparisonAggregates.stats.plannerCompleted,
      },
      {
        metric: 'Reflections',
        selected: currentAggregates.stats.reflectionsCount,
        compared: comparisonAggregates.stats.reflectionsCount,
      },
      {
        metric: 'Goals Done',
        selected: currentAggregates.stats.goalsCompleted,
        compared: comparisonAggregates.stats.goalsCompleted,
      },
    ],
    [currentAggregates.stats, comparisonAggregates.stats]
  );

  const handleWeekChange = (newStart) => {
    setSelectedWeekStart(newStart);
    const prev = shiftWeekBounds(newStart, -1);
    setCompareWeekStart(prev.weekStart);
    setNotice('');
    setLocalError('');
  };

  const handleGenerateReport = async () => {
    setGenerating(true);
    setNotice('');
    setLocalError('');
    try {
      const res = await generateWeeklyInsightForWeek({
        accessToken,
        weekStart: selectedBounds.weekStart,
        weekEnd: selectedBounds.weekEnd,
        currentStats: currentAggregates.stats,
        previousStats: comparisonAggregates.stats,
      });
      if (!res.ok) {
        setLocalError(res.error || 'Could not generate weekly report.');
      } else if (res.aiFallbackUsed) {
        setNotice(
          res.fallbackReason ||
            'AI service unavailable — created a privacy-respecting summary from your weekly statistics.'
        );
      } else {
        setNotice('Weekly Personal Insights report updated.');
      }
    } finally {
      setGenerating(false);
    }
  };

  const togglePrivacy = (key) => {
    setInsightsPrivacyPrefs((prev) => ({
      ...prev,
      [key]: !prev?.[key],
    }));
  };

  return (
    <div className="space-y-6 min-w-0 max-w-full overflow-x-hidden">
      {/* Header & Week Controls */}
      <Card gradient className="p-5 sm:p-6 min-w-0 overflow-hidden">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 dark:bg-[#2B2338]/90 text-xs font-bold text-[#6E4F8E] dark:text-[#E3AADD]">
              <CalendarRange size={14} />
              <span>
                Reporting Week: {formatDate(selectedBounds.weekStart)} –{' '}
                {formatDate(selectedBounds.weekEnd)}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#483957] dark:text-[#F4E7F8]">
              Your Weekly Personal Reflection & Progress Report
            </h2>
            <p className="text-sm text-[#6E5C7E] dark:text-[#C3B3CD] max-w-2xl">
              Review what moved smoothly this week, compare pace across weeks, and choose whether private mood or journal summaries are included.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3 w-full xl:w-auto">
            <label className="flex flex-col gap-1 text-xs font-bold text-[#5E4A73] dark:text-[#D9C7E8] w-full sm:w-auto max-w-full">
              <span>Viewing Week</span>
              <select
                aria-label="Viewing reporting week"
                value={selectedBounds.weekStart}
                onChange={(e) => handleWeekChange(e.target.value)}
                className="w-full sm:w-auto max-w-full rounded-xl bg-white/90 dark:bg-[#2B2338] border border-[#C8A8E9]/45 px-3 py-2 text-xs font-semibold text-[#483957] dark:text-[#F4E7F8]"
              >
                {recentWeeks.map((w, idx) => (
                  <option key={w.weekStart} value={w.weekStart}>
                    {idx === 0 ? 'Current Week: ' : ''}
                    {formatDate(w.weekStart)} – {formatDate(w.weekEnd)}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-bold text-[#5E4A73] dark:text-[#D9C7E8] w-full sm:w-auto max-w-full">
              <span>Compare Against</span>
              <select
                aria-label="Comparison week"
                value={compareBounds.weekStart}
                onChange={(e) => setCompareWeekStart(e.target.value)}
                className="w-full sm:w-auto max-w-full rounded-xl bg-white/90 dark:bg-[#2B2338] border border-[#C8A8E9]/45 px-3 py-2 text-xs font-semibold text-[#483957] dark:text-[#F4E7F8]"
              >
                {recentWeeks.map((w) => (
                  <option key={w.weekStart} value={w.weekStart}>
                    {formatDate(w.weekStart)} – {formatDate(w.weekEnd)}
                  </option>
                ))}
              </select>
            </label>

            <Button onClick={handleGenerateReport} disabled={generating || weeklyInsightsLoading}>
              {generating ? (
                <>
                  <RefreshCw size={15} className="animate-spin" />
                  Generating...
                </>
              ) : savedReportForSelectedWeek ? (
                <>
                  <RefreshCw size={15} />
                  Refresh Report
                </>
              ) : (
                <>
                  <Sparkles size={15} />
                  Generate Weekly Report
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Privacy Opt-In Bar */}
        <div className="mt-5 pt-4 border-t border-white/60 dark:border-[#C8A8E9]/20 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-[#5B476F] dark:text-[#D5C3E5]">
            <Shield size={16} className="shrink-0 mt-0.5 text-[#7A56AA] dark:text-[#E3AADD]" />
            <span>
              <strong>Privacy Controls:</strong> Mood trends and journal counts stay private by default. Enable opt-in below only when you want them included in your insights report.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(insightsPrivacyPrefs?.includeMood)}
              onClick={() => togglePrivacy('includeMood')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                insightsPrivacyPrefs?.includeMood
                  ? 'bg-[#C8A8E9]/45 border-[#8B5EC1] text-[#3A274B] dark:text-white'
                  : 'bg-white/75 dark:bg-[#2B2338] border-[#C8A8E9]/35 text-[#6E5C7E] dark:text-[#C3B3CD]'
              }`}
            >
              Mood Trends: {insightsPrivacyPrefs?.includeMood ? 'Opted In' : 'Private (Off)'}
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={Boolean(insightsPrivacyPrefs?.includeJournal)}
              onClick={() => togglePrivacy('includeJournal')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                insightsPrivacyPrefs?.includeJournal
                  ? 'bg-[#C8A8E9]/45 border-[#8B5EC1] text-[#3A274B] dark:text-white'
                  : 'bg-white/75 dark:bg-[#2B2338] border-[#C8A8E9]/35 text-[#6E5C7E] dark:text-[#C3B3CD]'
              }`}
            >
              Journal Activity: {insightsPrivacyPrefs?.includeJournal ? 'Opted In' : 'Private (Off)'}
            </button>
          </div>
        </div>
      </Card>

      {(weeklyInsightsStorageMode === 'local' || notice || localError || weeklyInsightsError) && (
        <div className="space-y-2">
          {weeklyInsightsStorageMode === 'local' && (
            <div className="rounded-xl bg-[#F4E7F8]/80 dark:bg-[#342946] border border-[#C8A8E9]/40 px-4 py-2.5 text-xs font-medium text-[#5D4972] dark:text-[#E3D3F0]">
              Weekly reports are saved locally for your account until SQL migration <code>003_phase13_weekly_insights.sql</code> is applied in Supabase.
            </div>
          )}
          {notice && (
            <div
              role="status"
              className="rounded-xl bg-[#C3C7F4]/35 dark:bg-[#2F3554] border border-[#C3C7F4] px-4 py-2.5 text-xs font-semibold text-[#3C446E] dark:text-[#E3E7FF]"
            >
              {notice}
            </div>
          )}
          {(localError || weeklyInsightsError) && (
            <div
              role="alert"
              className="rounded-xl bg-[#F6BCBA]/45 dark:bg-[#522D35] border border-[#F6BCBA] px-4 py-2.5 text-xs font-semibold text-[#7A2A31] dark:text-[#FFD6D5]"
            >
              {localError || weeklyInsightsError}
            </div>
          )}
        </div>
      )}

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <Card padding="p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#7E6C90] dark:text-[#B9A7C9]">
            <CheckCircle2 size={14} className="text-[#7A56AA]" />
            <span>Tasks</span>
          </div>
          <p className="text-xl font-extrabold text-[#483957] dark:text-[#F4E7F8] mt-1.5">
            {currentAggregates.stats.tasksCompleted} done
          </p>
          <p className="text-[11px] text-[#7E6C90] dark:text-[#B9A7C9]">
            {currentAggregates.stats.tasksPending} pending overall
          </p>
        </Card>

        <Card padding="p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#7E6C90] dark:text-[#B9A7C9]">
            <TrendingUp size={14} className="text-[#8B5EC1]" />
            <span>Goals</span>
          </div>
          <p className="text-xl font-extrabold text-[#483957] dark:text-[#F4E7F8] mt-1.5">
            {currentAggregates.stats.avgGoalProgress}%
          </p>
          <p className="text-[11px] text-[#7E6C90] dark:text-[#B9A7C9]">
            {currentAggregates.stats.activeGoals} active • {currentAggregates.stats.goalsCompleted} completed
          </p>
        </Card>

        <Card padding="p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#7E6C90] dark:text-[#B9A7C9]">
            <Clock size={14} className="text-[#6E5EB8]" />
            <span>Daily Planner</span>
          </div>
          <p className="text-xl font-extrabold text-[#483957] dark:text-[#F4E7F8] mt-1.5">
            {currentAggregates.stats.plannerCompleted}/{currentAggregates.stats.plannerTotal}
          </p>
          <p className="text-[11px] text-[#7E6C90] dark:text-[#B9A7C9]">
            Planned blocks done
          </p>
        </Card>

        <Card padding="p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#7E6C90] dark:text-[#B9A7C9]">
            <Compass size={14} className="text-[#B86E9E]" />
            <span>Reflections</span>
          </div>
          <p className="text-xl font-extrabold text-[#483957] dark:text-[#F4E7F8] mt-1.5">
            {currentAggregates.stats.reflectionsCount}
          </p>
          <p className="text-[11px] text-[#7E6C90] dark:text-[#B9A7C9]">
            Daily check-ins logged
          </p>
        </Card>

        <Card padding="p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#7E6C90] dark:text-[#B9A7C9]">
            <BookOpen size={14} className="text-[#8A6D9B]" />
            <span>Journal</span>
          </div>
          <p className="text-xl font-extrabold text-[#483957] dark:text-[#F4E7F8] mt-1.5">
            {insightsPrivacyPrefs?.includeJournal
              ? `${currentAggregates.stats.journalCount ?? 0}`
              : 'Private'}
          </p>
          <p className="text-[11px] text-[#7E6C90] dark:text-[#B9A7C9]">
            {insightsPrivacyPrefs?.includeJournal ? 'Entries this week' : 'Opt-in disabled'}
          </p>
        </Card>

        <Card padding="p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#7E6C90] dark:text-[#B9A7C9]">
            <HeartPulse size={14} className="text-[#C76E7A]" />
            <span>Mood & Focus</span>
          </div>
          <p className="text-xl font-extrabold text-[#483957] dark:text-[#F4E7F8] mt-1.5">
            {insightsPrivacyPrefs?.includeMood
              ? currentAggregates.stats.avgMoodScore != null
                ? `${currentAggregates.stats.avgMoodScore}/100`
                : 'No logs'
              : 'Private'}
          </p>
          <p className="text-[11px] text-[#7E6C90] dark:text-[#B9A7C9]">
            {currentAggregates.stats.focusSessions} focus session(s)
          </p>
        </Card>
      </div>

      {/* Recharts Visualisations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="min-w-0 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-extrabold text-[#483957] dark:text-[#F4E7F8] flex items-center gap-2">
                <BarChart3 size={17} className="text-[#8B5EC1]" />
                Daily Activity Breakdown (Mon–Sun)
              </h2>
              <p className="text-xs text-[#7E6C90] dark:text-[#B9A7C9]">
                Tasks checked off, reflections, and planned vs completed schedule blocks
              </p>
            </div>
          </div>

          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={currentAggregates.dailyBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(200,168,233,0.25)" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="tasksCompleted" name="Tasks Done" fill="#C8A8E9" radius={[6, 6, 0, 0]} />
                <Bar dataKey="plannerPlanned" name="Planned Blocks" fill="#C3C7F4" radius={[6, 6, 0, 0]} />
                <Bar dataKey="plannerCompleted" name="Blocks Done" fill="#E3AADD" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="min-w-0 overflow-hidden">
          <div className="mb-4">
            <h2 className="text-base font-extrabold text-[#483957] dark:text-[#F4E7F8]">
              Selected Week vs Comparison Week
            </h2>
            <p className="text-xs text-[#7E6C90] dark:text-[#B9A7C9]">
              Comparing {formatDate(selectedBounds.weekStart)} against{' '}
              {formatDate(compareBounds.weekStart)}
            </p>
          </div>

          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={comparisonChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(200,168,233,0.25)" />
                <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="selected" name="Selected Week" fill="#C8A8E9" radius={[6, 6, 0, 0]} />
                <Bar dataKey="compared" name="Comparison Week" fill="#F6BCBA" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="min-w-0 overflow-hidden">
          <div className="mb-4">
            <h2 className="text-base font-extrabold text-[#483957] dark:text-[#F4E7F8]">
              Goal Progress Overview
            </h2>
            <p className="text-xs text-[#7E6C90] dark:text-[#B9A7C9]">
              Current completion percentage across your tracked goals
            </p>
          </div>

          {currentAggregates.goalChartData.length === 0 ? (
            <div className="h-56 flex items-center justify-center rounded-xl border border-dashed border-[#C8A8E9]/40 text-xs font-semibold text-[#7E6C90] dark:text-[#C3B3CD] px-4 text-center">
              No goals recorded yet — add a goal in My Goals to visualise weekly goal progress.
            </div>
          ) : (
            <div className="h-56 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={currentAggregates.goalChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(200,168,233,0.25)" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="progress" name="Progress %" fill="#C8A8E9" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="min-w-0 overflow-hidden">
          <div className="mb-4">
            <h2 className="text-base font-extrabold text-[#483957] dark:text-[#F4E7F8]">
              Mood Trend (Opt-In Only)
            </h2>
            <p className="text-xs text-[#7E6C90] dark:text-[#B9A7C9]">
              Visualised strictly when Mood Trends opt-in is enabled — never diagnostic
            </p>
          </div>

          {!insightsPrivacyPrefs?.includeMood ? (
            <div className="h-56 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[#C8A8E9]/45 bg-[#FAF5FD]/60 dark:bg-[#261E33]/60 text-center p-5">
              <Shield size={24} className="text-[#8B5EC1]" />
              <p className="text-xs font-semibold text-[#5E4A73] dark:text-[#D5C3E5] max-w-sm">
                Mood data is excluded by default to keep emotional logs private. Toggle &ldquo;Mood Trends&rdquo; above if you choose to view this week&apos;s chart.
              </p>
            </div>
          ) : currentAggregates.stats.moodLogsCount === 0 ? (
            <div className="h-56 flex items-center justify-center rounded-xl border border-dashed border-[#C8A8E9]/40 text-xs font-semibold text-[#7E6C90] dark:text-[#C3B3CD] px-4 text-center">
              No mood check-ins were logged during {formatDate(selectedBounds.weekStart)} –{' '}
              {formatDate(selectedBounds.weekEnd)}.
            </div>
          ) : (
            <div className="h-56 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart data={currentAggregates.dailyBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(200,168,233,0.25)" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="moodScore"
                    name="Mood Score (0-100)"
                    stroke="#E3AADD"
                    strokeWidth={3}
                    connectNulls
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* AI Weekly Report & Past Reports History */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <Card className="xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-[#C8A8E9]/20">
            <div>
              <h2 className="text-base font-extrabold text-[#483957] dark:text-[#F4E7F8] flex items-center gap-2">
                <Sparkles size={17} className="text-[#8B5EC1]" />
                Personal Weekly Insights Narrative
              </h2>
              <p className="text-xs text-[#7E6C90] dark:text-[#B9A7C9]">
                {savedReportForSelectedWeek
                  ? `Generated (${savedReportForSelectedWeek.generationSource}) • Updated ${formatDate(
                      savedReportForSelectedWeek.updatedAt
                    )}`
                  : 'Generate a personalised summary for this reporting week based solely on your actual records.'}
              </p>
            </div>
          </div>

          {!savedReportForSelectedWeek ? (
            <div className="rounded-2xl border border-dashed border-[#C8A8E9]/45 bg-[#FAF5FD]/70 dark:bg-[#261E33]/60 p-8 text-center space-y-3">
              <Sparkles size={28} className="mx-auto text-[#8B5EC1]" />
              <h3 className="text-sm font-extrabold text-[#483957] dark:text-[#F4E7F8]">
                {currentAggregates.dataStatus === 'empty'
                  ? 'No logged activity in this reporting week yet'
                  : 'Ready to synthesise your weekly report'}
              </h3>
              <p className="text-xs text-[#7E6C90] dark:text-[#C3B3CD] max-w-md mx-auto">
                Click &ldquo;Generate Weekly Report&rdquo; to create and save an honest, structured reflection for{' '}
                {formatDate(selectedBounds.weekStart)} – {formatDate(selectedBounds.weekEnd)}.
              </p>
              <Button size="sm" onClick={handleGenerateReport} disabled={generating}>
                <Sparkles size={14} />
                Generate Weekly Report
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {savedReportForSelectedWeek.report?.sufficiencyNote && (
                <div className="rounded-xl bg-[#F4E7F8]/75 dark:bg-[#342946] border border-[#C8A8E9]/35 px-4 py-2.5 text-xs font-medium text-[#5D4972] dark:text-[#E3D3F0]">
                  {savedReportForSelectedWeek.report.sufficiencyNote}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {REPORT_SECTIONS.map((sec) => {
                  const items = savedReportForSelectedWeek.report?.[sec.key] || [];
                  return (
                    <div
                      key={sec.key}
                      className={`rounded-xl bg-white/85 dark:bg-[#261E33]/90 border border-[#C8A8E9]/25 p-4 ${sec.accent} ${
                        sec.key === 'nextWeekSuggestions' ? 'md:col-span-2' : ''
                      }`}
                    >
                      <h3 className="text-sm font-extrabold text-[#483957] dark:text-[#F4E7F8] mb-2">
                        {sec.title}
                      </h3>
                      <ul className="space-y-1.5 text-xs text-[#5E4A73] dark:text-[#D5C3E5] list-disc pl-4">
                        {items.map((line, idx) => (
                          <li key={idx}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        {/* Saved Past Weekly Reports */}
        <Card className="xl:col-span-4">
          <h2 className="text-base font-extrabold text-[#483957] dark:text-[#F4E7F8] mb-3">
            Saved Weekly Reports
          </h2>
          {weeklyInsightsReports.length === 0 ? (
            <p className="text-xs text-[#7E6C90] dark:text-[#C3B3CD]">
              Reports you generate are stored once per week so you can revisit them anytime without duplicates.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {weeklyInsightsReports.map((rep) => {
                const isSelected = rep.weekStart === selectedBounds.weekStart;
                return (
                  <li key={rep.weekStart}>
                    <button
                      type="button"
                      onClick={() => handleWeekChange(rep.weekStart)}
                      className={`w-full text-left rounded-xl p-3 border transition ${
                        isSelected
                          ? 'bg-[#F4E7F8] dark:bg-[#3A2F4B] border-[#8B5EC1]'
                          : 'bg-white/75 dark:bg-[#261E33] border-[#C8A8E9]/25 hover:border-[#C8A8E9]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#483957] dark:text-[#F4E7F8]">
                          {formatDate(rep.weekStart)} – {formatDate(rep.weekEnd)}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#C3C7F4]/45 text-[#483957] dark:text-[#F4E7F8]">
                          {rep.generationSource}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#7E6C90] dark:text-[#C3B3CD] mt-1">
                        {rep.aggregatedStats?.tasksCompleted ?? 0} tasks done •{' '}
                        {rep.aggregatedStats?.reflectionsCount ?? 0} reflections
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

export default WeeklyInsights;
