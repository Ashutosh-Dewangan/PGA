import { useState, useMemo } from 'react';
import {
  Compass,
  Play,
  Pause,
  RotateCcw,
  XCircle,
  CheckCircle2,
  Clock,
  Sparkles,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Award,
  BookmarkCheck,
  Target,
} from 'lucide-react';
import { useAppData, useAuth, useRouter } from '../hooks/useAppContexts';
import { GUIDED_JOURNEYS, getJourneyById } from '../data/journeys';
import { formatDate } from '../utils/dateUtils';
import { requestJourneyAiHelp } from '../services/journeysService';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';

const STATUS_BADGE = {
  active: 'bg-[#C3C7F4]/55 text-[#343C6E] dark:bg-[#313860] dark:text-[#DDE2FF]',
  paused: 'bg-[#F2DDDC] text-[#694957] dark:bg-[#493748] dark:text-[#F2DDDC]',
  completed: 'bg-[#BCE9CD]/65 text-[#225838] dark:bg-[#234733] dark:text-[#A9EDC2]',
  abandoned: 'bg-[#E5DCEB] text-[#6A5A75] dark:bg-[#352C40] dark:text-[#B9A7C9]',
};

function GuidedJourneys() {
  const { accessToken } = useAuth();
  const { navigate } = useRouter();
  const {
    userJourneys,
    userJourneysLoading,
    userJourneysError,
    userJourneysStorageMode,
    startJourney,
    pauseJourney,
    resumeJourney,
    abandonJourney,
    restartJourney,
    saveJourneyDayProgress,
    addJournalEntry,
  } = useAppData();

  const [selectedEnrolmentId, setSelectedEnrolmentId] = useState(null);
  const [previewJourneyId, setPreviewJourneyId] = useState(null);
  const [activeDayNumber, setActiveDayNumber] = useState(1);

  const [reflectionDraft, setReflectionDraft] = useState('');
  const [selectedEnrolmentSeed, setSelectedEnrolmentSeed] = useState('');
  const [savingDay, setSavingDay] = useState(false);
  const [journalSaving, setJournalSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [aiLoading, setAiLoading] = useState(false);
  const [aiReply, setAiReply] = useState('');
  const [aiActionLabel, setAiActionLabel] = useState('');

  const activeOrPausedEnrolments = useMemo(
    () => userJourneys.filter((u) => u.status === 'active' || u.status === 'paused'),
    [userJourneys]
  );

  const historyEnrolments = useMemo(
    () => userJourneys.filter((u) => u.status === 'completed' || u.status === 'abandoned'),
    [userJourneys]
  );

  const currentEnrolment = useMemo(() => {
    if (selectedEnrolmentId) {
      return userJourneys.find((u) => u.id === selectedEnrolmentId) || null;
    }
    return activeOrPausedEnrolments[0] || null;
  }, [selectedEnrolmentId, userJourneys, activeOrPausedEnrolments]);

  const currentJourneyDef = useMemo(
    () => (currentEnrolment ? getJourneyById(currentEnrolment.journeyId) : null),
    [currentEnrolment]
  );

  // Sync draft text smoothly whenever enrolment or viewed day changes
  const syncKey = `${currentEnrolment?.id || 'none'}:${activeDayNumber}`;
  if (syncKey !== selectedEnrolmentSeed) {
    setSelectedEnrolmentSeed(syncKey);
    const saved = currentEnrolment?.responses?.[String(activeDayNumber)]?.reflection || '';
    setReflectionDraft(saved);
    setAiReply('');
    setAiActionLabel('');
  }

  const currentDayDef = useMemo(() => {
    if (!currentJourneyDef) return null;
    return (
      currentJourneyDef.days.find((d) => d.day === activeDayNumber) ||
      currentJourneyDef.days[0]
    );
  }, [currentJourneyDef, activeDayNumber]);

  const previewJourney = useMemo(
    () => (previewJourneyId ? getJourneyById(previewJourneyId) : null),
    [previewJourneyId]
  );

  const handleSelectEnrolment = (enrolment) => {
    setSelectedEnrolmentId(enrolment.id);
    setActiveDayNumber(enrolment.currentDay || 1);
    setNotice('');
    setErrorMsg('');
  };

  const handleStartJourney = async (journeyId) => {
    setErrorMsg('');
    setNotice('');
    const existing = activeOrPausedEnrolments.find((e) => e.journeyId === journeyId);
    if (existing) {
      setSelectedEnrolmentId(existing.id);
      setActiveDayNumber(existing.currentDay || 1);
      setPreviewJourneyId(null);
      setNotice('Opened your existing active/paused journey so no duplicate was created.');
      return;
    }

    const res = await startJourney(journeyId);
    if (!res.ok) {
      setErrorMsg(res.error || 'Could not start journey.');
      return;
    }
    setSelectedEnrolmentId(res.enrolment.id);
    setActiveDayNumber(1);
    setPreviewJourneyId(null);
    setNotice('Journey started! Work through Day 1 at your own pace.');
  };

  const handleRestartJourney = async (journeyId) => {
    setErrorMsg('');
    setNotice('');
    const res = await restartJourney(journeyId);
    if (!res.ok) {
      setErrorMsg(res.error || 'Could not restart journey.');
      return;
    }
    setSelectedEnrolmentId(res.enrolment.id);
    setActiveDayNumber(1);
    setNotice('Started a fresh run from Day 1 while preserving your earlier history.');
  };

  const handleSaveProgress = async ({ markDayComplete }) => {
    if (!currentEnrolment || !currentJourneyDef) return;
    setSavingDay(true);
    setErrorMsg('');
    setNotice('');
    try {
      const res = await saveJourneyDayProgress({
        enrolmentId: currentEnrolment.id,
        dayNumber: activeDayNumber,
        durationDays: currentJourneyDef.durationDays,
        reflectionText: reflectionDraft,
        markComplete: markDayComplete,
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Could not save journey progress.');
      } else if (res.enrolment?.status === 'completed') {
        setNotice(`Congratulations on finishing "${currentJourneyDef.title}"!`);
      } else if (markDayComplete) {
        setNotice(`Day ${activeDayNumber} marked complete!`);
        if (activeDayNumber < currentJourneyDef.durationDays) {
          setActiveDayNumber(activeDayNumber + 1);
        }
      } else {
        setNotice(`Saved draft notes for Day ${activeDayNumber}.`);
      }
    } finally {
      setSavingDay(false);
    }
  };

  const handleSaveToJournal = async () => {
    if (!currentJourneyDef || !currentDayDef) return;
    const text = reflectionDraft.trim();
    if (!text) {
      setErrorMsg('Write a few thoughts in your Day reflection box before saving to My Journal.');
      return;
    }
    setJournalSaving(true);
    setErrorMsg('');
    setNotice('');
    try {
      const res = await addJournalEntry({
        title: `${currentJourneyDef.title} — Day ${currentDayDef.day}: ${currentDayDef.title}`,
        content: `Prompt: ${currentDayDef.journalPrompt}\n\n${text}`,
        mood: 'Calm',
        tags: ['Guided Journey', currentJourneyDef.category],
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Could not save to Journal.');
      } else {
        setNotice('Saved explicitly to your private Journal in My Space.');
      }
    } finally {
      setJournalSaving(false);
    }
  };

  const handleAiHelp = async (action, label) => {
    if (!currentJourneyDef || !currentDayDef) return;
    setAiLoading(true);
    setAiActionLabel(label);
    setErrorMsg('');
    try {
      const res = await requestJourneyAiHelp({
        accessToken,
        action,
        journeyTitle: currentJourneyDef.title,
        dayNumber: currentDayDef.day,
        dayTitle: currentDayDef.title,
        introduction: currentDayDef.introduction,
        guidedActivity: currentDayDef.guidedActivity,
        reflectionQuestions: currentDayDef.reflectionQuestions,
        userReflection: reflectionDraft,
      });
      setAiReply(res.reply);
    } catch (err) {
      setErrorMsg(err?.message || 'AI journey helper is unavailable right now.');
    } finally {
      setAiLoading(false);
    }
  };

  const completedDaysSet = useMemo(
    () => new Set(currentEnrolment?.completedDays || []),
    [currentEnrolment?.completedDays]
  );

  const progressPct = currentJourneyDef
    ? Math.round((completedDaysSet.size / currentJourneyDef.durationDays) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card gradient className="p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 dark:bg-[#2B2338]/90 text-xs font-bold text-[#6E4F8E] dark:text-[#E3AADD]">
              <Compass size={14} />
              <span>Guided Personal Journeys</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#483957] dark:text-[#F4E7F8]">
              Structured daily programmes for calm reflection & steady habits
            </h2>
            <p className="text-sm text-[#6E5C7E] dark:text-[#C3B3CD] max-w-2xl">
              Choose a 7, 14, or 21-day guided path. Progress saves day by day, pauses cleanly anytime, and optionally connects with your Journal and AI Companion.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => navigate('/goals')}>
              <Target size={14} />
              My Goals
            </Button>
            <Button variant="secondary" size="sm" onClick={() => navigate('/space')}>
              <BookOpen size={14} />
              My Journal
            </Button>
          </div>
        </div>
      </Card>

      {(userJourneysStorageMode === 'local' || notice || errorMsg || userJourneysError) && (
        <div className="space-y-2">
          {userJourneysStorageMode === 'local' && (
            <div className="rounded-xl bg-[#F4E7F8]/80 dark:bg-[#342946] border border-[#C8A8E9]/40 px-4 py-2.5 text-xs font-medium text-[#5D4972] dark:text-[#E3D3F0]">
              Journey progress is synced locally to your account until SQL migration <code>004_phase14_guided_journeys.sql</code> is applied in Supabase.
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
          {(errorMsg || userJourneysError) && (
            <div
              role="alert"
              className="rounded-xl bg-[#F6BCBA]/45 dark:bg-[#522D35] border border-[#F6BCBA] px-4 py-2.5 text-xs font-semibold text-[#7A2A31] dark:text-[#FFD6D5]"
            >
              {errorMsg || userJourneysError}
            </div>
          )}
        </div>
      )}

      {/* Active Journey Workspace */}
      {currentEnrolment && currentJourneyDef && currentDayDef ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Journey Status & Day Stepper */}
          <Card className="xl:col-span-4 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className={`inline-block text-[10px] font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-full ${
                    STATUS_BADGE[currentEnrolment.status] || STATUS_BADGE.active
                  }`}
                >
                  {currentEnrolment.status}
                </span>
                <h2 className="text-base font-extrabold text-[#483957] dark:text-[#F4E7F8] mt-1.5">
                  {currentJourneyDef.title}
                </h2>
                <p className="text-xs text-[#7E6C90] dark:text-[#B9A7C9]">
                  Started {formatDate(currentEnrolment.startedAt)}
                  {currentEnrolment.completedAt
                    ? ` • Completed ${formatDate(currentEnrolment.completedAt)}`
                    : ''}
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-bold text-[#5E4A73] dark:text-[#D5C3E5] mb-1">
                <span>
                  {completedDaysSet.size} / {currentJourneyDef.durationDays} days done
                </span>
                <span>{progressPct}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-[#F4E7F8] dark:bg-[#241D30] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-[11px] text-[#7E6C90] dark:text-[#B9A7C9] mt-1">
                {Math.max(0, currentJourneyDef.durationDays - completedDaysSet.size)} day(s) remaining
              </p>
            </div>

            {/* Day-by-Day Navigation Grid */}
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#6E5C7E] dark:text-[#C3B3CD] mb-2">
                Journey Days
              </h3>
              <div className="grid grid-cols-7 gap-1.5">
                {currentJourneyDef.days.map((d) => {
                  const done = completedDaysSet.has(d.day);
                  const viewing = d.day === activeDayNumber;
                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => setActiveDayNumber(d.day)}
                      aria-label={`Day ${d.day}${done ? ' (completed)' : ''}`}
                      className={`h-8 rounded-lg text-xs font-extrabold transition border ${
                        viewing
                          ? 'bg-[#C8A8E9] text-[#3A274B] border-[#8B5EC1] shadow-sm'
                          : done
                          ? 'bg-[#BCE9CD]/65 dark:bg-[#234733] text-[#225838] dark:text-[#A9EDC2] border-[#8ED1A8]/60'
                          : 'bg-[#FAF5FD] dark:bg-[#261E33] text-[#5E4A73] dark:text-[#D5C3E5] border-[#C8A8E9]/30 hover:border-[#C8A8E9]'
                      }`}
                    >
                      {d.day}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Lifecycle Controls */}
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#C8A8E9]/20">
              {currentEnrolment.status === 'active' && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => pauseJourney(currentEnrolment.id)}
                >
                  <Pause size={13} />
                  Pause
                </Button>
              )}
              {currentEnrolment.status === 'paused' && (
                <Button
                  size="sm"
                  onClick={() => resumeJourney(currentEnrolment.id)}
                >
                  <Play size={13} />
                  Resume
                </Button>
              )}
              {(currentEnrolment.status === 'active' ||
                currentEnrolment.status === 'paused') && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => abandonJourney(currentEnrolment.id)}
                >
                  <XCircle size={13} />
                  Abandon
                </Button>
              )}
              {(currentEnrolment.status === 'completed' ||
                currentEnrolment.status === 'abandoned') && (
                <Button
                  size="sm"
                  onClick={() => handleRestartJourney(currentJourneyDef.id)}
                >
                  <RotateCcw size={13} />
                  Restart Journey
                </Button>
              )}
            </div>
          </Card>

          {/* Right: Active Day Experience */}
          <Card className="xl:col-span-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#C8A8E9]/20">
              <div>
                <span className="text-xs font-extrabold text-[#7A56AA] dark:text-[#E3AADD] uppercase tracking-wide">
                  Day {currentDayDef.day} of {currentJourneyDef.durationDays} •{' '}
                  {currentDayDef.estimatedMinutes} min
                </span>
                <h2 className="text-lg font-extrabold text-[#483957] dark:text-[#F4E7F8] mt-0.5">
                  {currentDayDef.title}
                </h2>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={activeDayNumber <= 1}
                  onClick={() => setActiveDayNumber((d) => Math.max(1, d - 1))}
                  aria-label="Previous day"
                >
                  <ChevronLeft size={14} />
                  Prev
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={activeDayNumber >= currentJourneyDef.durationDays}
                  onClick={() =>
                    setActiveDayNumber((d) =>
                      Math.min(currentJourneyDef.durationDays, d + 1)
                    )
                  }
                  aria-label="Next day"
                >
                  Next
                  <ChevronRight size={14} />
                </Button>
              </div>
            </div>

            {currentEnrolment.status === 'paused' && (
              <div className="rounded-xl bg-[#F2DDDC]/70 dark:bg-[#493748] px-4 py-2.5 text-xs font-semibold text-[#694957] dark:text-[#F2DDDC] flex items-center justify-between gap-2">
                <span>This journey is currently paused. Resume anytime to pick right back up.</span>
                <Button size="sm" onClick={() => resumeJourney(currentEnrolment.id)}>
                  Resume
                </Button>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#7E6C90] dark:text-[#B9A7C9] mb-1">
                  Introduction
                </h3>
                <p className="text-sm text-[#483957] dark:text-[#EFE4F6] leading-relaxed">
                  {currentDayDef.introduction}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F4E7F8]/75 dark:bg-[#352A47] border border-[#C8A8E9]/35 p-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#6E4F8E] dark:text-[#E3AADD] mb-1.5">
                  Today&apos;s Guided Activity
                </h3>
                <p className="text-sm font-semibold text-[#483957] dark:text-[#F4E7F8] leading-relaxed">
                  {currentDayDef.guidedActivity}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#7E6C90] dark:text-[#B9A7C9] mb-2">
                  Thought-Provoking Questions
                </h3>
                <ul className="space-y-1.5 list-disc pl-5 text-sm text-[#5E4A73] dark:text-[#D5C3E5]">
                  {currentDayDef.reflectionQuestions.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              </div>

              {/* Optional Journaling & Reflection */}
              <div className="space-y-2 pt-2 border-t border-[#C8A8E9]/20">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-[#6E5C7E] dark:text-[#C3B3CD]">
                    Your Reflection Notes (Optional)
                  </span>
                  <span className="text-xs italic text-[#7E6C90] dark:text-[#B9A7C9]">
                    Prompt: {currentDayDef.journalPrompt}
                  </span>
                  <textarea
                    rows={4}
                    value={reflectionDraft}
                    onChange={(e) => setReflectionDraft(e.target.value)}
                    placeholder="Write honestly in your own words..."
                    className="rounded-xl bg-[#FAF5FD] dark:bg-[#261E33] border border-[#C8A8E9]/45 px-3.5 py-2.5 text-sm text-[#483957] dark:text-[#F4E7F8]"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleSaveProgress({ markDayComplete: false })}
                      disabled={savingDay || currentEnrolment.status === 'abandoned'}
                    >
                      Save Draft
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={handleSaveToJournal}
                      disabled={journalSaving}
                    >
                      <BookmarkCheck size={14} />
                      Save Reflection to Journal
                    </Button>
                  </div>

                  <Button
                    size="sm"
                    onClick={() => handleSaveProgress({ markDayComplete: true })}
                    disabled={savingDay || currentEnrolment.status === 'abandoned'}
                  >
                    <CheckCircle2 size={14} />
                    {completedDaysSet.has(currentDayDef.day)
                      ? 'Update Completed Day'
                      : `Complete Day ${currentDayDef.day}`}
                  </Button>
                </div>
              </div>

              {/* AI Companion Journey Assistant */}
              <div className="rounded-2xl bg-[#C3C7F4]/25 dark:bg-[#2D314F]/85 border border-[#C3C7F4]/50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#483957] dark:text-[#F4E7F8] flex items-center gap-1.5">
                    <Sparkles size={14} className="text-[#7A56AA] dark:text-[#E3AADD]" />
                    Optional AI Journey Companion
                  </h3>
                  <span className="text-[11px] text-[#6E5C7E] dark:text-[#C3B3CD]">
                    Supports reflection — does not guarantee clinical outcomes
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={aiLoading}
                    onClick={() => handleAiHelp('explain', 'Activity Explanation')}
                  >
                    Explain Activity
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={aiLoading}
                    onClick={() => handleAiHelp('explore', 'Exploring Questions')}
                  >
                    Explore Questions
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={aiLoading}
                    onClick={() => handleAiHelp('approach', 'Suggested Approach')}
                  >
                    How to Approach
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={aiLoading}
                    onClick={() => handleAiHelp('summarize', 'Reflection Summary')}
                  >
                    Summarise My Notes
                  </Button>
                </div>

                {aiLoading && (
                  <p className="text-xs font-semibold text-[#5E4A73] dark:text-[#D5C3E5]">
                    Preparing guidance for &ldquo;{aiActionLabel}&rdquo;...
                  </p>
                )}

                {aiReply && !aiLoading && (
                  <div className="rounded-xl bg-white/85 dark:bg-[#241D30] border border-[#C8A8E9]/30 p-3 text-xs text-[#483957] dark:text-[#F4E7F8] leading-relaxed whitespace-pre-line">
                    <p className="font-extrabold text-[#6E4F8E] dark:text-[#E3AADD] mb-1">
                      {aiActionLabel}
                    </p>
                    {aiReply}
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      ) : (
        <Card className="text-center py-8 space-y-2">
          <Compass size={32} className="mx-auto text-[#8B5EC1]" />
          <h2 className="text-base font-extrabold text-[#483957] dark:text-[#F4E7F8]">
            {userJourneysLoading ? 'Loading your Guided Journeys...' : 'No Active Journey Yet'}
          </h2>
          <p className="text-xs text-[#7E6C90] dark:text-[#C3B3CD] max-w-md mx-auto">
            Browse the 6 structured programmes below to preview daily activities and begin at your own pace.
          </p>
        </Card>
      )}

      {/* Active/Paused Switcher Pills when multiple enrolments exist */}
      {activeOrPausedEnrolments.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#6E5C7E] dark:text-[#C3B3CD]">
            Your In-Progress Journeys:
          </span>
          {activeOrPausedEnrolments.map((enr) => {
            const def = getJourneyById(enr.journeyId);
            if (!def) return null;
            const selected = currentEnrolment?.id === enr.id;
            return (
              <button
                key={enr.id}
                type="button"
                onClick={() => handleSelectEnrolment(enr)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  selected
                    ? 'bg-[#C8A8E9] text-[#3A274B] border-[#8B5EC1]'
                    : 'bg-white/80 dark:bg-[#30273D] text-[#483957] dark:text-[#F4E7F8] border-[#C8A8E9]/35'
                }`}
              >
                {def.title} ({enr.completedDays.length}/{def.durationDays}) • {enr.status}
              </button>
            );
          })}
        </div>
      )}

      {/* Journey Library */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#483957] dark:text-[#F4E7F8]">
            Guided Journey Library
          </h2>
          <span className="text-xs font-semibold text-[#7E6C90] dark:text-[#B9A7C9]">
            {GUIDED_JOURNEYS.length} curated programmes
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {GUIDED_JOURNEYS.map((journey) => {
            const inProgress = activeOrPausedEnrolments.find(
              (e) => e.journeyId === journey.id
            );
            const completedBefore = historyEnrolments.some(
              (e) => e.journeyId === journey.id && e.status === 'completed'
            );

            return (
              <Card
                key={journey.id}
                padding="p-5"
                className="flex flex-col justify-between gap-4 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div
                    className={`rounded-xl p-3 bg-gradient-to-br ${journey.accentGradient} dark:from-[#3A2F4B] dark:to-[#2C243B] flex items-center justify-between gap-2`}
                  >
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#483957] dark:text-[#F4E7F8]">
                      {journey.category}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/80 dark:bg-[#241D30] text-[#483957] dark:text-[#E3D3F0]">
                      {journey.durationDays} Days
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-extrabold text-[#483957] dark:text-[#F4E7F8]">
                      {journey.title}
                    </h3>
                    <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] mt-1 leading-relaxed">
                      {journey.subtitle}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#5E4A73] dark:text-[#D5C3E5]">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} />
                      {journey.dailyTimeCommitment}
                    </span>
                    <span>•</span>
                    <span>{journey.difficulty}</span>
                    {completedBefore && (
                      <span className="inline-flex items-center gap-1 text-[#2D754A] dark:text-[#86DFAA] font-bold">
                        <Award size={12} />
                        Completed previously
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#C8A8E9]/20">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setPreviewJourneyId(journey.id)}
                  >
                    Preview Details
                  </Button>

                  {inProgress ? (
                    <Button
                      size="sm"
                      onClick={() => handleSelectEnrolment(inProgress)}
                    >
                      {inProgress.status === 'paused' ? 'Open (Paused)' : 'Continue'}
                    </Button>
                  ) : completedBefore ? (
                    <Button
                      size="sm"
                      onClick={() => handleRestartJourney(journey.id)}
                    >
                      <RotateCcw size={13} />
                      Restart
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => handleStartJourney(journey.id)}
                    >
                      <Play size={13} />
                      Start Journey
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Journey History Section */}
      {historyEnrolments.length > 0 && (
        <Card>
          <h2 className="text-base font-extrabold text-[#483957] dark:text-[#F4E7F8] mb-3">
            Journey History
          </h2>
          <ul className="space-y-2">
            {historyEnrolments.map((item) => {
              const def = getJourneyById(item.journeyId);
              if (!def) return null;
              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF5FD] dark:bg-[#261E33] border border-[#C8A8E9]/25 p-3 text-xs"
                >
                  <div>
                    <span className="font-extrabold text-[#483957] dark:text-[#F4E7F8]">
                      {def.title}
                    </span>{' '}
                    <span
                      className={`ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        STATUS_BADGE[item.status] || STATUS_BADGE.completed
                      }`}
                    >
                      {item.status}
                    </span>
                    <p className="text-[11px] text-[#7E6C90] dark:text-[#B9A7C9] mt-0.5">
                      {item.completedDays.length}/{def.durationDays} days • Started{' '}
                      {formatDate(item.startedAt)}
                      {item.completedAt ? ` • Finished ${formatDate(item.completedAt)}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleSelectEnrolment(item)}
                    >
                      View Notes
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleRestartJourney(def.id)}
                    >
                      <RotateCcw size={12} />
                      Restart
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {/* Journey Details Preview Modal */}
      <Modal
        isOpen={Boolean(previewJourney)}
        onClose={() => setPreviewJourneyId(null)}
        title={previewJourney ? previewJourney.title : ''}
        maxWidth="max-w-2xl"
      >
        {previewJourney && (
          <div className="space-y-4">
            <p className="text-sm text-[#5E4A73] dark:text-[#D5C3E5] leading-relaxed">
              {previewJourney.subtitle}
            </p>

            <div className="flex flex-wrap gap-3 text-xs font-bold text-[#483957] dark:text-[#F4E7F8]">
              <span className="px-2.5 py-1 rounded-lg bg-[#F4E7F8] dark:bg-[#3A2F4B]">
                Duration: {previewJourney.durationDays} days
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#F2DDDC] dark:bg-[#493748]">
                Daily Commitment: {previewJourney.dailyTimeCommitment}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#C3C7F4]/45 dark:bg-[#313860]">
                Level: {previewJourney.difficulty}
              </span>
            </div>

            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#7E6C90] dark:text-[#B9A7C9] mb-1.5">
                What You Will Learn
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-xs text-[#5E4A73] dark:text-[#D5C3E5]">
                {previewJourney.learningObjectives.map((obj, idx) => (
                  <li key={idx}>{obj}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#7E6C90] dark:text-[#B9A7C9] mb-2">
                Preview of Daily Activities (First 4 Days)
              </h3>
              <ul className="space-y-2">
                {previewJourney.days.slice(0, 4).map((d) => (
                  <li
                    key={d.day}
                    className="rounded-xl bg-[#FAF5FD] dark:bg-[#261E33] border border-[#C8A8E9]/25 p-3 text-xs"
                  >
                    <p className="font-extrabold text-[#483957] dark:text-[#F4E7F8]">
                      Day {d.day}: {d.title} ({d.estimatedMinutes} min)
                    </p>
                    <p className="text-[#6E5C7E] dark:text-[#C3B3CD] mt-0.5">
                      {d.guidedActivity}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#C8A8E9]/20">
              <Button variant="secondary" onClick={() => setPreviewJourneyId(null)}>
                Close
              </Button>
              <Button onClick={() => handleStartJourney(previewJourney.id)}>
                <Play size={14} />
                Start {previewJourney.title}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default GuidedJourneys;
