import { useState, useMemo } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Smile,
  TrendingUp,
  Target,
  Activity,
  Trash2,
  Info,
  Plus,
  Loader2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { useAppData } from '../hooks/useAppContexts';
import { MOOD_OPTIONS, GOAL_CATEGORIES } from '../data/seedData';
import { formatDate, getTodayISO } from '../utils/dateUtils';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

const CHART_COLORS = ['#C3C7F4', '#C8A8E9', '#E3AADD', '#F2DDDC', '#F6BCBA', '#A982C6'];

function MyProgress() {
  const {
    moodEntries,
    moodsLoading,
    moodsError,
    refreshMoods,
    addMoodEntry,
    deleteMoodEntry,
    goals,
    journalEntries,
    reflections,
    activityLog,
  } = useAppData();

  const [selectedMood, setSelectedMood] = useState(MOOD_OPTIONS[0]);
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [timeframe, setTimeframe] = useState('weekly');
  const [checkinSaved, setCheckinSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const handleCheckin = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setLocalError('');
    setSubmitting(true);
    try {
      const res = await addMoodEntry({
        mood: selectedMood.label,
        score: selectedMood.score,
        note,
        date,
      });
      if (!res?.ok) {
        setLocalError(res?.error || 'Could not log mood check-in.');
        return;
      }
      setNote('');
      setCheckinSaved(true);
      setTimeout(() => setCheckinSaved(false), 2400);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMood = async (id) => {
    if (busyId === id) return;
    setLocalError('');
    setBusyId(id);
    try {
      const res = await deleteMoodEntry(id);
      if (res && !res.ok && res.error) {
        setLocalError(res.error);
      }
    } finally {
      setBusyId(null);
    }
  };

  const filteredMoods = useMemo(() => {
    const daysLimit = timeframe === 'weekly' ? 7 : 30;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - daysLimit);

    return [...moodEntries]
      .filter((entry) => {
        const d = new Date(entry.date);
        return Number.isNaN(d.getTime()) || d >= cutoff;
      })
      .sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [moodEntries, timeframe]);

  const trendSeries = useMemo(
    () =>
      filteredMoods.map((entry) => ({
        dateLabel: formatDate(entry.date),
        score: entry.score,
        mood: entry.mood,
      })),
    [filteredMoods]
  );

  const distributionSeries = useMemo(() => {
    const counts = {};
    filteredMoods.forEach((m) => {
      counts[m.mood] = (counts[m.mood] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [filteredMoods]);

  const goalTrendSeries = useMemo(
    () =>
      GOAL_CATEGORIES.map((cat) => {
        const inCat = goals.filter((g) => g.category === cat);
        const avgProgress = inCat.length
          ? Math.round(inCat.reduce((sum, g) => sum + (g.progress || 0), 0) / inCat.length)
          : 0;
        return {
          category: cat.replace('Mental Well-being', 'Well-being'),
          progress: avgProgress,
          count: inCat.length,
        };
      }).filter((item) => item.count > 0),
    [goals]
  );

  const activityOverview = [
    {
      label: 'Mood Check-ins',
      value: moodEntries.length,
      bg: 'bg-[#F4E7F8] dark:bg-[#3A2F4B]',
    },
    {
      label: 'Goals Completed',
      value: goals.filter((g) => g.completed).length,
      bg: 'bg-[#C3C7F4]/45 dark:bg-[#2F3354]',
    },
    {
      label: 'Focus Sessions',
      value: activityLog.focusSessions || 0,
      bg: 'bg-[#F2DDDC] dark:bg-[#493241]',
    },
    {
      label: 'Breathing & Grounding',
      value: (activityLog.breathingSessions || 0) + (activityLog.groundingSessions || 0),
      bg: 'bg-[#E3AADD]/40 dark:bg-[#45304F]',
    },
    {
      label: 'Journal & Reflections',
      value: journalEntries.length + reflections.length,
      bg: 'bg-[#F6BCBA]/45 dark:bg-[#4F3239]',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Disclaimer */}
      <div className="rounded-2xl px-4 py-2.5 bg-white/75 dark:bg-[#30273D]/90 border border-[#C8A8E9]/30 flex items-center gap-2 text-xs text-[#5E4B70] dark:text-[#D9CBE6]">
        <Info size={15} className="shrink-0 text-[#76569A] dark:text-[#E3AADD]" />
        <span>
          Your mood and activity charts are for personal reflection and pattern awareness — they are not medical assessments or clinical diagnoses.
        </span>
      </div>

      {(localError || moodsError) && (
        <div
          role="alert"
          className="rounded-2xl px-4 py-3 bg-[#F6BCBA]/35 border border-[#F6BCBA] flex items-center justify-between gap-3 text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            {localError || moodsError}
          </span>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setLocalError('');
              refreshMoods();
            }}
          >
            <RefreshCw size={13} /> Retry
          </Button>
        </div>
      )}

      {/* Daily Mood Check-in + Activity Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4">
        <Card gradient>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-extrabold flex items-center gap-2 m-0">
              <Smile size={18} /> Daily Mood Check-in
            </h2>
            {checkinSaved && (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white/85 dark:bg-[#201B2B] text-[#4C7A57] dark:text-[#A8E6BA]">
                Logged!
              </span>
            )}
          </div>

          <form onSubmit={handleCheckin} className="space-y-3.5">
            <div className="flex flex-wrap gap-2">
              {MOOD_OPTIONS.map((m) => {
                const active = selectedMood.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMood(m)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition ${
                      active
                        ? 'bg-[#C8A8E9] text-[#3A274B] border-transparent shadow-xs scale-[1.02]'
                        : 'bg-white/80 dark:bg-[#201B2B]/80 border-[#C8A8E9]/25 hover:bg-white'
                    }`}
                  >
                    {m.emoji} {m.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_150px] gap-2.5">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note (e.g., slept well, busy afternoon)..."
                aria-label="Optional mood note"
                className="px-3.5 py-2 rounded-xl border border-white/80 dark:border-[#C8A8E9]/25 bg-white/85 dark:bg-[#201B2B]/85 text-xs sm:text-sm outline-none"
              />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-label="Mood entry date"
                className="px-3 py-2 rounded-xl border border-white/80 dark:border-[#C8A8E9]/25 bg-white/85 dark:bg-[#201B2B]/85 text-xs outline-none"
              />
            </div>

            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <Plus size={15} /> Log Mood Check-in
                </>
              )}
            </Button>
          </form>
        </Card>

        <Card>
          <h2 className="text-base font-extrabold flex items-center gap-2 mb-3">
            <Activity size={18} /> Activity Overview
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
            {activityOverview.map((item) => (
              <div key={item.label} className={`${item.bg} rounded-xl p-3`}>
                <div className="text-xl font-extrabold">{item.value}</div>
                <div className="text-[11px] font-semibold text-[#69577E] dark:text-[#C3B3CD]">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-base font-extrabold m-0 flex items-center gap-2">
          <TrendingUp size={18} /> Visual Analytics
        </h2>
        <div className="inline-flex gap-1.5 p-1 rounded-xl bg-white/80 dark:bg-[#30273D] border border-[#C8A8E9]/25">
          {[
            { id: 'weekly', label: 'Weekly (7 Days)' },
            { id: 'monthly', label: 'Monthly (30 Days)' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTimeframe(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                timeframe === opt.id
                  ? 'bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B]'
                  : 'text-[#69577E] dark:text-[#C3B3CD]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Mood Trend */}
        <Card className="lg:col-span-2">
          <h3 className="text-sm font-extrabold mb-3">
            {timeframe === 'weekly' ? 'Weekly' : 'Monthly'} Mood Check-in Trend (Score 0–100)
          </h3>
          {trendSeries.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-[#8E7E98] text-center">
              No mood check-ins recorded in this timeframe yet. Use the check-in card above to start!
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendSeries}>
                  <defs>
                    <linearGradient id="progressMoodGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#E3AADD" stopOpacity={0.7} />
                      <stop offset="100%" stopColor="#C3C7F4" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(200,168,233,0.2)" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(val, _name, props) => [
                      `${val}/100 (${props.payload.mood})`,
                      'Check-in',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#C8A8E9"
                    strokeWidth={3}
                    fill="url(#progressMoodGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* Mood Distribution */}
        <Card>
          <h3 className="text-sm font-extrabold mb-3">Mood Distribution</h3>
          {distributionSeries.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-[#8E7E98] text-center">
              Log mood check-ins to see your breakdown.
            </div>
          ) : (
            <div className="h-56 flex flex-col">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distributionSeries}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={42}
                      outerRadius={72}
                      paddingAngle={3}
                    >
                      {distributionSeries.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={CHART_COLORS[idx % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => [`${v} check-in(s)`, 'Count']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-2 text-[10px] pt-1">
                {distributionSeries.map((item, idx) => (
                  <span key={item.name} className="inline-flex items-center gap-1 font-bold">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ background: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    {item.name} ({item.value})
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Goal Completion Trends + Mood History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <h3 className="text-sm font-extrabold mb-3 flex items-center gap-2">
            <Target size={16} /> Goal Completion by Category (%)
          </h3>
          {goalTrendSeries.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-[#8E7E98] text-center">
              Add goals in My Goals to visualize category progress here.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={goalTrendSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(200,168,233,0.2)" />
                  <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [`${v}% avg progress`, 'Progress']} />
                  <Bar dataKey="progress" fill="#C8A8E9" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <h3 className="text-sm font-extrabold mb-3">Mood History ({moodEntries.length})</h3>
          {moodsLoading && moodEntries.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center gap-2 text-xs text-[#8E7E98]">
              <Loader2 size={20} className="animate-spin text-[#76569A] dark:text-[#E3AADD]" />
              <span>Loading mood check-ins...</span>
            </div>
          ) : moodEntries.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-[#8E7E98] text-center">
              No mood check-in history yet.
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {moodEntries.map((entry) => {
                const moodMeta = MOOD_OPTIONS.find((m) => m.label === entry.mood);
                return (
                  <div
                    key={entry.id}
                    className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-[#F4E7F8]/70 dark:bg-[#201B2B]/70 border border-[#C8A8E9]/20"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-extrabold">
                        <span>
                          {moodMeta?.emoji || '🌿'} {entry.mood}
                        </span>
                        <span className="text-[10px] font-semibold text-[#8E7E98]">
                          {formatDate(entry.date)} · {entry.score}/100
                        </span>
                      </div>
                      {entry.note && (
                        <p className="text-[11px] text-[#6E5C7E] dark:text-[#C3B3CD] m-0 mt-0.5">
                          {entry.note}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={busyId === entry.id}
                      onClick={() => handleDeleteMood(entry.id)}
                      aria-label={`Delete mood entry from ${entry.date}`}
                      className="p-1 rounded-lg text-[#8E7E98] hover:text-[#9B3B3B] hover:bg-[#F2DDDC]/70 transition shrink-0 disabled:opacity-50"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export default MyProgress;
