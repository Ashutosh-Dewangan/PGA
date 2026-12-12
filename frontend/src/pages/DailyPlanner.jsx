import { useState, useMemo } from 'react';
import {
  CalendarClock,
  Sparkles,
  Plus,
  CheckCircle2,
  Circle,
  SkipForward,
  Trash2,
  Pencil,
  RefreshCw,
  Clock3,
  AlertTriangle,
  Coffee,
  MessageCircle,
  ArrowRight,
  CalendarPlus,
} from 'lucide-react';
import { useAppData, useAuth, useRouter } from '../hooks/useAppContexts';
import { getTodayISO, formatDate } from '../utils/dateUtils';
import {
  computePlanSummary,
  findTimeSlotOverlaps,
  formatDurationLabel,
  parseTimeToMinutes,
  rescheduleIncompleteActivities,
  sortPlanItems,
} from '../utils/plannerUtils';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';

const CATEGORY_STYLES = {
  task: 'bg-[#C3C7F4]/40 text-[#483957] dark:text-[#F4E7F8] border-[#C3C7F4]',
  goal: 'bg-[#C8A8E9]/35 text-[#483957] dark:text-[#F4E7F8] border-[#C8A8E9]',
  break: 'bg-[#F2DDDC]/65 text-[#694957] dark:bg-[#493748] dark:text-[#F2DDDC] border-[#F6BCBA]',
  custom: 'bg-[#F4E7F8]/80 text-[#5C4970] dark:bg-[#3A2F4B] dark:text-[#E8DAF0] border-[#E3AADD]/50',
};

const PRIORITY_STYLES = {
  High: 'bg-[#F6BCBA]/65 text-[#5E2832] dark:text-[#FFE0DF]',
  Medium: 'bg-[#F4E7F8] text-[#5B4170] dark:bg-[#3A2F4B] dark:text-[#E5D3F3]',
  Low: 'bg-[#C3C7F4]/45 text-[#3F4876] dark:bg-[#2F3554] dark:text-[#DCE0FF]',
};

const EMPTY_ACTIVITY_FORM = {
  id: null,
  title: '',
  startTime: '10:00',
  endTime: '10:45',
  category: 'custom',
  priority: 'Medium',
  rationale: '',
  taskId: null,
  goalId: null,
  status: 'pending',
};

function DailyPlanner() {
  const { accessToken } = useAuth();
  const { navigate } = useRouter();
  const {
    tasks,
    goals,
    dailyPlansByDate,
    dailyPlannerLoading,
    dailyPlannerError,
    dailyPlannerStorageMode,
    generateDailyPlanForDate,
    saveDailyPlanForDate,
  } = useAppData();

  const [selectedDate, setSelectedDate] = useState(getTodayISO);
  const currentPlan = dailyPlansByDate?.[selectedDate] || null;

  const [availableHours, setAvailableHours] = useState(4);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [preferences, setPreferences] = useState('');
  const [commitments, setCommitments] = useState([]);
  const [commitmentDraft, setCommitmentDraft] = useState({
    title: '',
    startTime: '13:00',
    endTime: '14:00',
  });

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');
  const [formError, setFormError] = useState('');

  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [activityForm, setActivityForm] = useState(EMPTY_ACTIVITY_FORM);
  const [activityError, setActivityError] = useState('');
  const [syncedPlanKey, setSyncedPlanKey] = useState('');

  // Sync form inputs cleanly when switching dates or loading a stored plan
  const currentPlanKey = `${selectedDate}:${currentPlan?.id || 'none'}`;
  if (currentPlanKey !== syncedPlanKey) {
    setSyncedPlanKey(currentPlanKey);
    if (currentPlan) {
      setAvailableHours(currentPlan.availableHours ?? 4);
      setStartTime(currentPlan.startTime || '09:00');
      setEndTime(currentPlan.endTime || '18:00');
      setPreferences(currentPlan.preferences || '');
      setCommitments(
        Array.isArray(currentPlan.commitments) ? currentPlan.commitments : []
      );
    } else {
      setCommitments([]);
    }
    setFormError('');
  }

  const pendingTasks = useMemo(() => tasks.filter((t) => !t.done), [tasks]);
  const activeGoals = useMemo(() => goals.filter((g) => !g.completed), [goals]);
  const summary = useMemo(
    () =>
      computePlanSummary(
        currentPlan || {
          availableHours,
          items: [],
        }
      ),
    [currentPlan, availableHours]
  );

  const sortedItems = useMemo(
    () => sortPlanItems(currentPlan?.items || []),
    [currentPlan?.items]
  );

  const overlaps = useMemo(() => findTimeSlotOverlaps(sortedItems), [sortedItems]);

  const handleAddCommitment = () => {
    setFormError('');
    const title = commitmentDraft.title.trim();
    const sMin = parseTimeToMinutes(commitmentDraft.startTime);
    const eMin = parseTimeToMinutes(commitmentDraft.endTime);

    if (!title) {
      setFormError('Enter a commitment title before adding.');
      return;
    }
    if (sMin === null || eMin === null || eMin <= sMin) {
      setFormError('Commitment end time must be after its start time.');
      return;
    }
    setCommitments((prev) => [
      ...prev,
      {
        id: `commit-${Date.now()}`,
        title,
        startTime: commitmentDraft.startTime,
        endTime: commitmentDraft.endTime,
      },
    ]);
    setCommitmentDraft({ title: '', startTime: '13:00', endTime: '14:00' });
  };

  const handleRemoveCommitment = (id) => {
    setCommitments((prev) => prev.filter((c) => c.id !== id));
  };

  const handleGeneratePlan = async () => {
    setFormError('');
    setStatusNotice('');
    const sMin = parseTimeToMinutes(startTime);
    const eMin = parseTimeToMinutes(endTime);
    if (sMin === null || eMin === null || eMin <= sMin + 15) {
      setFormError('End time must be at least 15 minutes after start time.');
      return;
    }
    if (availableHours < 0.5 || availableHours > 16) {
      setFormError('Available hours must be between 0.5 and 16.');
      return;
    }

    setGenerating(true);
    try {
      const result = await generateDailyPlanForDate({
        accessToken,
        planDate: selectedDate,
        availableHours: Number(availableHours),
        startTime,
        endTime,
        commitments,
        preferences: preferences.trim(),
      });
      if (!result.ok) {
        setFormError(result.error || 'Could not generate your daily plan.');
      } else if (result.aiFallbackUsed) {
        setStatusNotice(
          result.fallbackReason ||
            'AI service unavailable — built a structured schedule deterministically from your tasks and goals.'
        );
      } else {
        setStatusNotice('Personalised AI schedule created and saved.');
      }
    } finally {
      setGenerating(false);
    }
  };

  const persistUpdatedItems = async (nextItems, customSummary) => {
    setSaving(true);
    setFormError('');
    try {
      const basePlan = currentPlan || {
        planDate: selectedDate,
        availableHours: Number(availableHours),
        startTime,
        endTime,
        commitments,
        preferences,
        summary: customSummary || `Custom schedule for ${selectedDate}.`,
        generationSource: 'manual',
      };
      const res = await saveDailyPlanForDate(selectedDate, {
        ...basePlan,
        availableHours: Number(availableHours),
        startTime,
        endTime,
        commitments,
        preferences,
        items: nextItems,
      });
      if (!res.ok) {
        setFormError(res.error || 'Could not save plan update.');
      }
      return res;
    } finally {
      setSaving(false);
    }
  };

  const handleToggleItemStatus = async (itemId, nextStatus) => {
    const nextItems = sortedItems.map((item) =>
      item.id === itemId ? { ...item, status: nextStatus } : item
    );
    await persistUpdatedItems(nextItems);
  };

  const handleDeleteItem = async (itemId) => {
    const nextItems = sortedItems.filter((item) => item.id !== itemId);
    await persistUpdatedItems(nextItems);
  };

  const handleReschedulePending = async () => {
    if (sortedItems.length === 0) return;
    setStatusNotice('');
    const nextItems = rescheduleIncompleteActivities({
      items: sortedItems,
      startTime,
      endTime,
    });
    const res = await persistUpdatedItems(nextItems);
    if (res.ok) {
      setStatusNotice('Incomplete activities neatly shifted into available non-overlapping slots.');
    }
  };

  const openCreateModal = () => {
    setActivityError('');
    setActivityForm({
      ...EMPTY_ACTIVITY_FORM,
      startTime,
      endTime: startTime === '09:00' ? '09:45' : endTime,
    });
    setActivityModalOpen(true);
  };

  const openEditModal = (item) => {
    setActivityError('');
    setActivityForm({
      id: item.id,
      title: item.title,
      startTime: item.startTime,
      endTime: item.endTime,
      category: item.category || 'custom',
      priority: item.priority || 'Medium',
      rationale: item.rationale || '',
      taskId: item.taskId || null,
      goalId: item.goalId || null,
      status: item.status || 'pending',
    });
    setActivityModalOpen(true);
  };

  const handleSaveActivityModal = async (e) => {
    e.preventDefault();
    setActivityError('');
    const title = activityForm.title.trim();
    if (!title) {
      setActivityError('Please give this activity a title.');
      return;
    }
    const sMin = parseTimeToMinutes(activityForm.startTime);
    const eMin = parseTimeToMinutes(activityForm.endTime);
    if (sMin === null || eMin === null || eMin <= sMin) {
      setActivityError('End time must be after start time.');
      return;
    }

    const durationMinutes = eMin - sMin;
    const isEditing = Boolean(activityForm.id);
    const nextItem = {
      id: activityForm.id || `custom-${Date.now()}`,
      taskId: activityForm.taskId || null,
      goalId: activityForm.goalId || null,
      title,
      startTime: activityForm.startTime,
      endTime: activityForm.endTime,
      durationMinutes,
      category: activityForm.category,
      priority: activityForm.priority,
      rationale: activityForm.rationale.trim(),
      status: activityForm.status,
    };

    const nextItems = isEditing
      ? sortedItems.map((it) => (it.id === activityForm.id ? nextItem : it))
      : [...sortedItems, nextItem];

    const res = await persistUpdatedItems(nextItems);
    if (res.ok) {
      setActivityModalOpen(false);
    } else {
      setActivityError(res.error || 'Could not save activity.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Overview Strip */}
      <Card gradient className="p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/75 dark:bg-[#2B2338]/85 text-xs font-bold text-[#6E4F8E] dark:text-[#E3AADD]">
              <CalendarClock size={14} />
              <span>AI Daily Planner • {formatDate(selectedDate)}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#483957] dark:text-[#F4E7F8]">
              Organise a realistic, calm day around what matters most
            </h2>
            <p className="text-sm text-[#6E5C7E] dark:text-[#C3B3CD] max-w-2xl">
              Prioritises upcoming task deadlines, active goals, commitments, and breathing room without duplicating your tasks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-bold text-[#5E4A73] dark:text-[#D9C7E8] flex flex-col gap-1">
              <span>Plan Date</span>
              <input
                type="date"
                aria-label="Plan date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value || getTodayISO())}
                className="rounded-xl bg-white/90 dark:bg-[#2B2338] border border-[#C8A8E9]/45 px-3 py-2 text-sm font-semibold text-[#483957] dark:text-[#F4E7F8]"
              />
            </label>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-5">
          <div className="rounded-xl bg-white/80 dark:bg-[#2B2338]/90 p-3.5 border border-white/80 dark:border-[#C8A8E9]/20">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#7E6C90] dark:text-[#B9A7C9]">
              Daily Completion
            </p>
            <p className="text-xl font-extrabold text-[#483957] dark:text-[#F4E7F8] mt-1">
              {summary.completionPct}%
            </p>
          </div>
          <div className="rounded-xl bg-white/80 dark:bg-[#2B2338]/90 p-3.5 border border-white/80 dark:border-[#C8A8E9]/20">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#7E6C90] dark:text-[#B9A7C9]">
              Planned Blocks
            </p>
            <p className="text-xl font-extrabold text-[#483957] dark:text-[#F4E7F8] mt-1">
              {summary.total}
            </p>
          </div>
          <div className="rounded-xl bg-white/80 dark:bg-[#2B2338]/90 p-3.5 border border-white/80 dark:border-[#C8A8E9]/20">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#7E6C90] dark:text-[#B9A7C9]">
              Completed
            </p>
            <p className="text-xl font-extrabold text-[#3E6A52] dark:text-[#9BE3B8] mt-1">
              {summary.completed}
            </p>
          </div>
          <div className="rounded-xl bg-white/80 dark:bg-[#2B2338]/90 p-3.5 border border-white/80 dark:border-[#C8A8E9]/20">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#7E6C90] dark:text-[#B9A7C9]">
              Pending
            </p>
            <p className="text-xl font-extrabold text-[#6E4F8E] dark:text-[#E3AADD] mt-1">
              {summary.pending}
            </p>
          </div>
          <div className="rounded-xl bg-white/80 dark:bg-[#2B2338]/90 p-3.5 border border-white/80 dark:border-[#C8A8E9]/20 col-span-2 sm:col-span-1">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#7E6C90] dark:text-[#B9A7C9]">
              Available / Used
            </p>
            <p className="text-base sm:text-lg font-extrabold text-[#483957] dark:text-[#F4E7F8] mt-1">
              {availableHours}h / {formatDurationLabel(summary.plannedMinutes)}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="h-2.5 w-full rounded-full bg-white/75 dark:bg-[#241D30] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#C8A8E9] via-[#E3AADD] to-[#C3C7F4] transition-all duration-300"
              style={{ width: `${summary.completionPct}%` }}
            />
          </div>
          {currentPlan?.summary && (
            <p className="text-xs font-medium text-[#5D4C6D] dark:text-[#D4C3E4] mt-2">
              {currentPlan.summary}
            </p>
          )}
        </div>
      </Card>

      {(dailyPlannerStorageMode === 'local' || statusNotice || dailyPlannerError || formError) && (
        <div className="space-y-2">
          {dailyPlannerStorageMode === 'local' && (
            <div className="rounded-xl bg-[#F4E7F8]/80 dark:bg-[#342946] border border-[#C8A8E9]/40 px-4 py-2.5 text-xs font-medium text-[#5D4972] dark:text-[#E3D3F0]">
              Plans are currently synced locally to your account browser profile until SQL migration <code>002_phase12_daily_planner.sql</code> is applied in Supabase.
            </div>
          )}
          {statusNotice && (
            <div
              role="status"
              className="rounded-xl bg-[#C3C7F4]/35 dark:bg-[#2F3554] border border-[#C3C7F4] px-4 py-2.5 text-xs font-semibold text-[#3C446E] dark:text-[#E3E7FF]"
            >
              {statusNotice}
            </div>
          )}
          {(formError || dailyPlannerError) && (
            <div
              role="alert"
              className="rounded-xl bg-[#F6BCBA]/45 dark:bg-[#522D35] border border-[#F6BCBA] px-4 py-2.5 text-xs font-semibold text-[#7A2A31] dark:text-[#FFD6D5]"
            >
              {formError || dailyPlannerError}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Generator Controls Column */}
        <div className="xl:col-span-5 space-y-5">
          <Card>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-extrabold text-[#483957] dark:text-[#F4E7F8] flex items-center gap-2">
                <Sparkles size={17} className="text-[#8B5EC1]" />
                Plan Preferences & Inputs
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#5D4972] dark:text-[#D9C7E8]">
                {pendingTasks.length} tasks • {activeGoals.length} goals
              </span>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex flex-col gap-1 text-xs font-bold text-[#5E4A73] dark:text-[#D5C3E5]">
                  <span>Available Hours</span>
                  <input
                    type="number"
                    min="0.5"
                    max="16"
                    step="0.5"
                    value={availableHours}
                    onChange={(e) => setAvailableHours(Number(e.target.value))}
                    className="rounded-xl bg-[#F9F4FC] dark:bg-[#261E33] border border-[#C8A8E9]/40 px-3 py-2 text-sm font-semibold text-[#483957] dark:text-[#F4E7F8]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold text-[#5E4A73] dark:text-[#D5C3E5]">
                  <span>Start Time</span>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="rounded-xl bg-[#F9F4FC] dark:bg-[#261E33] border border-[#C8A8E9]/40 px-3 py-2 text-sm font-semibold text-[#483957] dark:text-[#F4E7F8]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold text-[#5E4A73] dark:text-[#D5C3E5]">
                  <span>End Time</span>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="rounded-xl bg-[#F9F4FC] dark:bg-[#261E33] border border-[#C8A8E9]/40 px-3 py-2 text-sm font-semibold text-[#483957] dark:text-[#F4E7F8]"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1 text-xs font-bold text-[#5E4A73] dark:text-[#D5C3E5]">
                <span>Personal Preferences (Optional)</span>
                <textarea
                  rows={2}
                  value={preferences}
                  onChange={(e) => setPreferences(e.target.value)}
                  placeholder="e.g. Deep focus in the morning, gentle pace after 4 PM"
                  className="rounded-xl bg-[#F9F4FC] dark:bg-[#261E33] border border-[#C8A8E9]/40 px-3 py-2 text-sm text-[#483957] dark:text-[#F4E7F8] resize-none"
                />
              </label>

              {/* Fixed Commitments */}
              <div className="space-y-2 pt-1 border-t border-[#C8A8E9]/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#5E4A73] dark:text-[#D5C3E5]">
                    Existing Commitments ({commitments.length})
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    placeholder="Class, meeting, commute..."
                    aria-label="Commitment title"
                    value={commitmentDraft.title}
                    onChange={(e) =>
                      setCommitmentDraft((prev) => ({ ...prev, title: e.target.value }))
                    }
                    className="sm:col-span-5 rounded-xl bg-[#F9F4FC] dark:bg-[#261E33] border border-[#C8A8E9]/40 px-3 py-1.5 text-xs font-medium text-[#483957] dark:text-[#F4E7F8]"
                  />
                  <input
                    type="time"
                    aria-label="Commitment start time"
                    value={commitmentDraft.startTime}
                    onChange={(e) =>
                      setCommitmentDraft((prev) => ({ ...prev, startTime: e.target.value }))
                    }
                    className="sm:col-span-3 rounded-xl bg-[#F9F4FC] dark:bg-[#261E33] border border-[#C8A8E9]/40 px-2 py-1.5 text-xs font-semibold text-[#483957] dark:text-[#F4E7F8]"
                  />
                  <input
                    type="time"
                    aria-label="Commitment end time"
                    value={commitmentDraft.endTime}
                    onChange={(e) =>
                      setCommitmentDraft((prev) => ({ ...prev, endTime: e.target.value }))
                    }
                    className="sm:col-span-3 rounded-xl bg-[#F9F4FC] dark:bg-[#261E33] border border-[#C8A8E9]/40 px-2 py-1.5 text-xs font-semibold text-[#483957] dark:text-[#F4E7F8]"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleAddCommitment}
                    aria-label="Add commitment"
                    className="sm:col-span-1 px-2"
                  >
                    <Plus size={14} />
                  </Button>
                </div>

                {commitments.length > 0 && (
                  <ul className="space-y-1.5 mt-2">
                    {commitments.map((c) => (
                      <li
                        key={c.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-[#F4E7F8]/70 dark:bg-[#3A2F4B]/70 px-3 py-1.5 text-xs"
                      >
                        <span className="font-semibold text-[#483957] dark:text-[#F4E7F8] truncate">
                          {c.title} ({c.startTime}–{c.endTime})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCommitment(c.id)}
                          aria-label={`Remove commitment ${c.title}`}
                          className="text-[#8E5B65] hover:text-[#6B2B37] dark:text-[#F6BCBA]"
                        >
                          <Trash2 size={13} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <Button
                  type="button"
                  onClick={handleGeneratePlan}
                  disabled={generating || dailyPlannerLoading}
                  className="flex-1"
                >
                  {generating ? (
                    <>
                      <RefreshCw size={15} className="animate-spin" />
                      Building Plan...
                    </>
                  ) : currentPlan ? (
                    <>
                      <RefreshCw size={15} />
                      Regenerate AI Plan
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} />
                      Generate AI Plan
                    </>
                  )}
                </Button>
              </div>
            </div>
          </Card>

          {/* PGA Ecosystem Links Card */}
          <Card>
            <h3 className="text-sm font-extrabold text-[#483957] dark:text-[#F4E7F8] mb-3">
              Connected Across PGA
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/goals')}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#F4E7F8]/75 dark:bg-[#382D49] p-3 text-left text-xs font-bold text-[#483957] dark:text-[#F4E7F8] hover:brightness-95 transition"
              >
                <span>Edit Tasks & Goals</span>
                <ArrowRight size={14} />
              </button>
              <button
                type="button"
                onClick={() => navigate('/break')}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#F2DDDC]/75 dark:bg-[#413142] p-3 text-left text-xs font-bold text-[#483957] dark:text-[#F4E7F8] hover:brightness-95 transition"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Coffee size={13} />
                  Take a Break
                </span>
                <ArrowRight size={14} />
              </button>
              <button
                type="button"
                onClick={() => navigate('/companion')}
                className="sm:col-span-2 flex items-center justify-between gap-2 rounded-xl bg-[#C3C7F4]/40 dark:bg-[#313654] p-3 text-left text-xs font-bold text-[#483957] dark:text-[#F4E7F8] hover:brightness-95 transition"
              >
                <span className="inline-flex items-center gap-1.5">
                  <MessageCircle size={13} />
                  Ask AI Companion about priorities or overwhelm
                </span>
                <ArrowRight size={14} />
              </button>
            </div>
          </Card>
        </div>

        {/* Schedule Timeline Column */}
        <div className="xl:col-span-7 space-y-4">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-extrabold text-[#483957] dark:text-[#F4E7F8]">
                  Scheduled Timeline
                </h2>
                <p className="text-xs text-[#7E6C90] dark:text-[#B9A7C9]">
                  {currentPlan?.generationSource === 'gemini'
                    ? 'AI-prioritised schedule'
                    : currentPlan?.generationSource === 'deterministic'
                    ? 'Deterministic schedule'
                    : currentPlan
                    ? 'Custom schedule'
                    : 'Ready to generate or add blocks'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {sortedItems.some((i) => i.status === 'pending') && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleReschedulePending}
                    disabled={saving}
                  >
                    <Clock3 size={13} />
                    Reschedule Incomplete
                  </Button>
                )}
                <Button type="button" size="sm" onClick={openCreateModal}>
                  <CalendarPlus size={14} />
                  Add Activity
                </Button>
              </div>
            </div>

            {overlaps.length > 0 && (
              <div
                role="alert"
                className="mb-4 rounded-xl bg-[#F6BCBA]/45 dark:bg-[#522D35] border border-[#F6BCBA] p-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#7A2A31] dark:text-[#FFD6D5]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle size={14} />
                  Time slot overlap detected between &ldquo;{overlaps[0].firstTitle}&rdquo; and &ldquo;
                  {overlaps[0].secondTitle}&rdquo;.
                </span>
                <Button size="sm" variant="coral" onClick={handleReschedulePending}>
                  Auto-Resolve Overlaps
                </Button>
              </div>
            )}

            {dailyPlannerLoading ? (
              <div className="py-10 text-center text-sm font-semibold text-[#7E6C90] dark:text-[#C3B3CD]">
                Loading your Daily Planner...
              </div>
            ) : sortedItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#C8A8E9]/45 bg-[#FAF5FD]/70 dark:bg-[#261E33]/60 p-8 text-center space-y-3">
                <CalendarClock size={30} className="mx-auto text-[#8B5EC1]" />
                <h3 className="text-sm font-extrabold text-[#483957] dark:text-[#F4E7F8]">
                  No activities scheduled for {formatDate(selectedDate)} yet
                </h3>
                <p className="text-xs text-[#7E6C90] dark:text-[#C3B3CD] max-w-md mx-auto">
                  {pendingTasks.length === 0
                    ? 'Your task list is currently empty. Generate a light starter structure or add custom activities manually.'
                    : `You have ${pendingTasks.length} pending task(s) and ${activeGoals.length} active goal(s) ready to arrange.`}
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  <Button size="sm" onClick={handleGeneratePlan} disabled={generating}>
                    <Sparkles size={14} />
                    Generate Schedule
                  </Button>
                  <Button size="sm" variant="secondary" onClick={openCreateModal}>
                    <Plus size={14} />
                    Add Custom Activity
                  </Button>
                </div>
              </div>
            ) : (
              <ul className="space-y-3">
                {sortedItems.map((item) => {
                  const isDone = item.status === 'completed';
                  const isSkipped = item.status === 'skipped';
                  return (
                    <li
                      key={item.id}
                      className={`rounded-2xl border p-4 transition-all ${
                        isDone
                          ? 'bg-[#F4FBF6]/90 dark:bg-[#24372E]/65 border-[#9BE3B8]/50'
                          : isSkipped
                          ? 'bg-[#F8F5FA]/60 dark:bg-[#251E30]/60 border-[#C8A8E9]/20 opacity-70'
                          : 'bg-white/90 dark:bg-[#282036]/95 border-[#C8A8E9]/30 hover:border-[#C8A8E9]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleItemStatus(
                                item.id,
                                isDone ? 'pending' : 'completed'
                              )
                            }
                            aria-label={
                              isDone
                                ? `Mark ${item.title} pending`
                                : `Mark ${item.title} completed`
                            }
                            className="mt-0.5 text-[#7A56AA] dark:text-[#E3AADD] hover:scale-110 transition shrink-0"
                          >
                            {isDone ? (
                              <CheckCircle2 size={20} className="text-[#3E885B] dark:text-[#86DFAA]" />
                            ) : (
                              <Circle size={20} />
                            )}
                          </button>

                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-extrabold text-[#5D4972] dark:text-[#E3D3F0] tabular-nums">
                                {item.startTime} – {item.endTime}
                              </span>
                              <span className="text-[11px] font-semibold text-[#7E6C90] dark:text-[#B9A7C9]">
                                ({formatDurationLabel(item.durationMinutes)})
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide ${
                                  CATEGORY_STYLES[item.category] || CATEGORY_STYLES.custom
                                }`}
                              >
                                {item.category}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  PRIORITY_STYLES[item.priority] || PRIORITY_STYLES.Medium
                                }`}
                              >
                                {item.priority}
                              </span>
                            </div>

                            <h3
                              className={`text-sm font-extrabold text-[#483957] dark:text-[#F4E7F8] ${
                                isDone || isSkipped ? 'line-through opacity-75' : ''
                              }`}
                            >
                              {item.title}
                            </h3>

                            {item.rationale && (
                              <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD]">
                                {item.rationale}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 self-end sm:self-start shrink-0">
                          {item.category === 'break' && (
                            <button
                              type="button"
                              onClick={() => navigate('/break')}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#F2DDDC] dark:bg-[#493748] text-[#5D3F4D] dark:text-[#F2DDDC] hover:brightness-95 transition"
                            >
                              Open Break Tools
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleItemStatus(
                                item.id,
                                isSkipped ? 'pending' : 'skipped'
                              )
                            }
                            aria-label={isSkipped ? `Restore ${item.title}` : `Skip ${item.title}`}
                            title={isSkipped ? 'Restore activity' : 'Skip activity'}
                            className="p-1.5 rounded-lg text-[#7E6C90] hover:bg-[#F4E7F8] dark:hover:bg-[#3A2F4B] transition"
                          >
                            <SkipForward size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            aria-label={`Edit ${item.title}`}
                            title="Edit activity"
                            className="p-1.5 rounded-lg text-[#7E6C90] hover:bg-[#F4E7F8] dark:hover:bg-[#3A2F4B] transition"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id)}
                            aria-label={`Delete ${item.title}`}
                            title="Delete activity"
                            className="p-1.5 rounded-lg text-[#A34852] hover:bg-[#F6BCBA]/40 transition"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {/* Add/Edit Activity Modal */}
      <Modal
        isOpen={activityModalOpen}
        onClose={() => setActivityModalOpen(false)}
        title={activityForm.id ? 'Edit Scheduled Activity' : 'Add Custom Activity'}
      >
        <form onSubmit={handleSaveActivityModal} className="space-y-4">
          {activityError && (
            <div
              role="alert"
              className="rounded-xl bg-[#F6BCBA]/45 border border-[#F6BCBA] px-3 py-2 text-xs font-semibold text-[#7A2A31]"
            >
              {activityError}
            </div>
          )}

          <label className="flex flex-col gap-1 text-xs font-bold">
            <span>Activity Title</span>
            <input
              type="text"
              value={activityForm.title}
              onChange={(e) =>
                setActivityForm((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="e.g. Revise Chapter 4 Notes"
              className="rounded-xl bg-[#F9F4FC] dark:bg-[#261E33] border border-[#C8A8E9]/40 px-3 py-2 text-sm"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs font-bold">
              <span>Start Time</span>
              <input
                type="time"
                value={activityForm.startTime}
                onChange={(e) =>
                  setActivityForm((prev) => ({ ...prev, startTime: e.target.value }))
                }
                className="rounded-xl bg-[#F9F4FC] dark:bg-[#261E33] border border-[#C8A8E9]/40 px-3 py-2 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold">
              <span>End Time</span>
              <input
                type="time"
                value={activityForm.endTime}
                onChange={(e) =>
                  setActivityForm((prev) => ({ ...prev, endTime: e.target.value }))
                }
                className="rounded-xl bg-[#F9F4FC] dark:bg-[#261E33] border border-[#C8A8E9]/40 px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs font-bold">
              <span>Category</span>
              <select
                value={activityForm.category}
                onChange={(e) =>
                  setActivityForm((prev) => ({ ...prev, category: e.target.value }))
                }
                className="rounded-xl bg-[#F9F4FC] dark:bg-[#261E33] border border-[#C8A8E9]/40 px-3 py-2 text-sm"
              >
                <option value="task">Task</option>
                <option value="goal">Goal</option>
                <option value="break">Break</option>
                <option value="custom">Custom</option>
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-bold">
              <span>Priority</span>
              <select
                value={activityForm.priority}
                onChange={(e) =>
                  setActivityForm((prev) => ({ ...prev, priority: e.target.value }))
                }
                className="rounded-xl bg-[#F9F4FC] dark:bg-[#261E33] border border-[#C8A8E9]/40 px-3 py-2 text-sm"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1 text-xs font-bold">
            <span>Note / Priority Reason (Optional)</span>
            <input
              type="text"
              value={activityForm.rationale}
              onChange={(e) =>
                setActivityForm((prev) => ({ ...prev, rationale: e.target.value }))
              }
              placeholder="Why this slot works for you"
              className="rounded-xl bg-[#F9F4FC] dark:bg-[#261E33] border border-[#C8A8E9]/40 px-3 py-2 text-sm"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setActivityModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {activityForm.id ? 'Save Changes' : 'Add to Schedule'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default DailyPlanner;
