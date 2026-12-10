import { useState, useEffect, useRef } from 'react';
import {
  Wind,
  Timer,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Heart,
  Eye,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { useAppData, useRouter } from '../hooks/useAppContexts';
import { getTodayISO } from '../utils/dateUtils';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import MusicLibrarySection from '../components/music/MusicLibrarySection';

const BREATH_PHASES = [
  { label: 'Inhale Slowly', seconds: 4, scale: 'scale-115' },
  { label: 'Hold Gently', seconds: 4, scale: 'scale-115' },
  { label: 'Exhale Softly', seconds: 6, scale: 'scale-90' },
];

const POMODORO_PRESETS = [
  { id: 'focus', label: 'Focus Session (25m)', minutes: 25 },
  { id: 'short', label: 'Short Break (5m)', minutes: 5 },
  { id: 'long', label: 'Long Break (15m)', minutes: 15 },
];

const GROUNDING_STEPS = [
  { count: 5, sense: 'See', prompt: 'Notice 5 quiet details around your room or window.' },
  { count: 4, sense: 'Feel', prompt: 'Notice 4 physical sensations (chair, feet on floor, air).' },
  { count: 3, sense: 'Hear', prompt: 'Listen for 3 distinct background sounds near or far.' },
  { count: 2, sense: 'Smell', prompt: 'Notice 2 subtle scents around you (tea, fresh air, soap).' },
  { count: 1, sense: 'Appreciate', prompt: 'Name 1 small steady thing you are glad for right now.' },
];

const RELAXING_PROMPTS = [
  'Drop your shoulders away from your ears and unclench your jaw for 10 seconds.',
  'Look 20 feet away from your screen at something natural or still for 20 seconds.',
  'Sip a glass of water slowly without checking notifications.',
  'Write down one task you are consciously postponing until tomorrow so your mind can rest.',
  'Take three unhurried breaths where your exhale is slightly longer than your inhale.',
];

function TakeBreak() {
  const { recordActivity, saveReflection, reflections } = useAppData();
  const { routeState } = useRouter();
  const musicSectionRef = useRef(null);

  useEffect(() => {
    if (routeState?.focusMusic && musicSectionRef.current) {
      musicSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [routeState]);

  // Breathing Exercise state
  const [breathMinutes, setBreathMinutes] = useState(2);
  const [breathRunning, setBreathRunning] = useState(false);
  const [breathRemaining, setBreathRemaining] = useState(120);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [phaseElapsed, setPhaseElapsed] = useState(0);

  // Pomodoro state
  const [presetId, setPresetId] = useState('focus');
  const [pomoRunning, setPomoRunning] = useState(false);
  const [pomoRemaining, setPomoRemaining] = useState(25 * 60);
  const [pomoNotice, setPomoNotice] = useState('');

  // Grounding + Mindfulness + Gratitude state
  const [groundingDone, setGroundingDone] = useState([]);
  const [promptIdx, setPromptIdx] = useState(0);
  const [quickGratitude, setQuickGratitude] = useState('');
  const [gratitudeSaved, setGratitudeSaved] = useState(false);

  // Breathing loop
  useEffect(() => {
    if (!breathRunning) return undefined;
    const id = setInterval(() => {
      setBreathRemaining((rem) => {
        if (rem <= 1) {
          setBreathRunning(false);
          recordActivity('breathingSessions');
          return 0;
        }
        return rem - 1;
      });

      setPhaseElapsed((el) => {
        const currentPhase = BREATH_PHASES[phaseIdx];
        if (el + 1 >= currentPhase.seconds) {
          setPhaseIdx((p) => (p + 1) % BREATH_PHASES.length);
          return 0;
        }
        return el + 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [breathRunning, phaseIdx, recordActivity]);

  // Pomodoro loop
  useEffect(() => {
    if (!pomoRunning) return undefined;
    const id = setInterval(() => {
      setPomoRemaining((rem) => {
        if (rem <= 1) {
          setPomoRunning(false);
          if (presetId === 'focus') {
            recordActivity('focusSessions');
            setPomoNotice('Focus session complete! Consider taking a 5-minute break.');
          } else {
            setPomoNotice('Break complete — return gently whenever ready.');
          }
          return 0;
        }
        return rem - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [pomoRunning, presetId, recordActivity]);

  const selectBreathDuration = (mins) => {
    setBreathRunning(false);
    setBreathMinutes(mins);
    setBreathRemaining(mins * 60);
    setPhaseIdx(0);
    setPhaseElapsed(0);
  };

  const selectPreset = (preset) => {
    setPomoRunning(false);
    setPresetId(preset.id);
    setPomoRemaining(preset.minutes * 60);
    setPomoNotice('');
  };

  const toggleGroundingStep = (count) => {
    setGroundingDone((prev) => {
      const next = prev.includes(count)
        ? prev.filter((c) => c !== count)
        : [...prev, count];
      if (next.length === GROUNDING_STEPS.length && prev.length < GROUNDING_STEPS.length) {
        recordActivity('groundingSessions');
      }
      return next;
    });
  };

  const handleSaveGratitude = async (e) => {
    e.preventDefault();
    if (!quickGratitude.trim()) return;
    const today = getTodayISO();
    const existing = reflections.find((r) => r.date === today) || {};
    const res = await saveReflection({
      date: today,
      gratitude: quickGratitude.trim(),
      wentWell: existing.wentWell || '',
      couldImprove: existing.couldImprove || '',
      feelingToday: existing.feelingToday || '',
    });
    if (res?.ok) {
      setQuickGratitude('');
      setGratitudeSaved(true);
      setTimeout(() => setGratitudeSaved(false), 2500);
    }
  };

  const currentPhase = BREATH_PHASES[phaseIdx];
  const phaseCountdown = currentPhase.seconds - phaseElapsed;
  const breathClock = `${String(Math.floor(breathRemaining / 60)).padStart(
    2,
    '0'
  )}:${String(breathRemaining % 60).padStart(2, '0')}`;
  const pomoClock = `${String(Math.floor(pomoRemaining / 60)).padStart(
    2,
    '0'
  )}:${String(pomoRemaining % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-5">
      {/* Row 1: Breathing + Pomodoro */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Guided Breathing */}
        <Card gradient className="flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold flex items-center gap-2 m-0">
                <Wind size={18} /> Guided Breathing
              </h3>
              <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] m-0 mt-0.5">
                4s inhale · 4s hold · 6s slow exhale
              </p>
            </div>

            <div className="flex gap-1.5">
              {[1, 2, 5].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => selectBreathDuration(m)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                    breathMinutes === m
                      ? 'bg-[#C8A8E9] text-[#3A274B]'
                      : 'bg-white/75 dark:bg-[#201B2B]/70 text-[#69577E] dark:text-[#C3B3CD]'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center py-6">
            <div
              className={`w-40 h-40 rounded-full bg-gradient-to-br from-[#E3AADD]/75 via-[#C8A8E9]/70 to-[#C3C7F4]/80 border-4 border-white/80 dark:border-[#C8A8E9]/40 shadow-lg flex flex-col items-center justify-center text-center transition-transform duration-1000 ease-in-out ${
                breathRunning ? currentPhase.scale : 'scale-100'
              }`}
            >
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#483957] dark:text-[#201B2B]">
                {breathRunning ? currentPhase.label : 'Ready'}
              </span>
              <span className="text-2xl font-extrabold text-[#3A274B] mt-1">
                {breathRunning ? `${phaseCountdown}s` : breathClock}
              </span>
            </div>
            {breathRunning && (
              <span className="text-xs font-bold text-[#6E5C7E] dark:text-[#C3B3CD] mt-4">
                Session time left: {breathClock}
              </span>
            )}
          </div>

          <div className="flex justify-center gap-2.5">
            <Button
              onClick={() => {
                if (breathRemaining === 0) setBreathRemaining(breathMinutes * 60);
                setBreathRunning((r) => !r);
              }}
            >
              {breathRunning ? <Pause size={16} /> : <Play size={16} />}
              {breathRunning ? 'Pause' : 'Start Breathing'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => selectBreathDuration(breathMinutes)}
            >
              <RotateCcw size={15} /> Reset
            </Button>
          </div>
        </Card>

        {/* Focus Timer (Pomodoro) */}
        <Card className="flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-extrabold flex items-center gap-2 m-0">
              <Timer size={18} /> Pomodoro Focus & Break Timer
            </h3>
            <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] m-0 mt-0.5">
              Alternate calm deep work with intentional rest.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {POMODORO_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectPreset(preset)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  presetId === preset.id
                    ? 'bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B]'
                    : 'bg-[#F4E7F8]/80 dark:bg-[#201B2B] text-[#69577E] dark:text-[#C3B3CD]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col items-center justify-center py-4">
            <div className="w-40 h-40 rounded-full border-[6px] border-[#C8A8E9] bg-[#F4E7F8]/55 dark:bg-[#201B2B]/65 flex flex-col items-center justify-center shadow-inner">
              <span className="text-3xl font-extrabold tracking-tight">
                {pomoClock}
              </span>
              <span className="text-[11px] font-bold text-[#8E7E98] dark:text-[#C3B3CD] uppercase mt-1">
                {presetId === 'focus' ? 'Focus' : 'Break'}
              </span>
            </div>

            {pomoNotice && (
              <div className="mt-3 px-3 py-1.5 rounded-xl bg-[#C3C7F4]/45 text-xs font-bold text-center">
                {pomoNotice}
              </div>
            )}
          </div>

          <div className="flex justify-center gap-2.5">
            <Button
              onClick={() => {
                setPomoNotice('');
                setPomoRunning((r) => !r);
              }}
            >
              {pomoRunning ? <Pause size={16} /> : <Play size={16} />}
              {pomoRunning ? 'Pause' : pomoRemaining < 25 * 60 && presetId === 'focus' && pomoRemaining > 0 ? 'Resume' : 'Start'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                const current =
                  POMODORO_PRESETS.find((p) => p.id === presetId) || POMODORO_PRESETS[0];
                selectPreset(current);
              }}
            >
              <RotateCcw size={15} /> Reset
            </Button>
          </div>
        </Card>
      </div>

      {/* Row 2: Grounding + Gratitude + Mindfulness */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 5-4-3-2-1 Grounding */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-extrabold flex items-center gap-2 m-0">
              <Eye size={18} /> 5-4-3-2-1 Grounding Exercise
            </h3>
            <button
              type="button"
              onClick={() => setGroundingDone([])}
              className="text-xs font-bold text-[#76569A] dark:text-[#E3AADD] hover:underline bg-transparent border-0"
            >
              Reset ({groundingDone.length}/5)
            </button>
          </div>

          <div className="space-y-2">
            {GROUNDING_STEPS.map((step) => {
              const checked = groundingDone.includes(step.count);
              return (
                <button
                  key={step.count}
                  type="button"
                  onClick={() => toggleGroundingStep(step.count)}
                  className={`w-full text-left flex items-center gap-3 p-3 rounded-xl border transition ${
                    checked
                      ? 'bg-[#F4E7F8] dark:bg-[#3A2F4B] border-[#C8A8E9]/60 opacity-85'
                      : 'bg-white/60 dark:bg-[#201B2B]/60 border-[#C8A8E9]/20 hover:bg-[#F4E7F8]/50'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 ${
                      checked
                        ? 'bg-[#C8A8E9] text-[#3A274B]'
                        : 'bg-[#F2DDDC] dark:bg-[#493241]'
                    }`}
                  >
                    {checked ? <CheckCircle2 size={16} /> : step.count}
                  </span>
                  <div>
                    <div className="text-xs font-extrabold">
                      {step.count} Things You {step.sense}
                    </div>
                    <div className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD]">
                      {step.prompt}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Quick Gratitude + Mindfulness Prompt */}
        <div className="space-y-4">
          <Card>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-extrabold flex items-center gap-1.5 m-0">
                <Sparkles size={16} /> Mindful Pause Prompt
              </h3>
              <button
                type="button"
                onClick={() => setPromptIdx((i) => (i + 1) % RELAXING_PROMPTS.length)}
                aria-label="Next mindfulness prompt"
                className="p-1.5 rounded-lg bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#6B4894] dark:text-[#E3AADD]"
              >
                <RefreshCw size={14} />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-[#5E4B70] dark:text-[#D9CBE6] leading-relaxed p-3 rounded-xl bg-[#F4E7F8]/70 dark:bg-[#201B2B]/70 m-0">
              {RELAXING_PROMPTS[promptIdx]}
            </p>
          </Card>

          <Card>
            <h3 className="text-sm font-extrabold flex items-center gap-1.5 mb-2">
              <Heart size={16} className="text-[#9E5278] dark:text-[#F6BCBA]" /> Quick Gratitude Activity
            </h3>
            <p className="text-xs text-[#8E7E98] dark:text-[#C3B3CD] mb-2.5">
              Jot down one small thing you appreciate — it saves to Today&apos;s Reflection in My Space.
            </p>
            <form onSubmit={handleSaveGratitude} className="space-y-2.5">
              <textarea
                rows={3}
                value={quickGratitude}
                onChange={(e) => setQuickGratitude(e.target.value)}
                placeholder="Today I am grateful for..."
                className="w-full px-3 py-2 rounded-xl border border-[#C8A8E9]/30 bg-white/80 dark:bg-[#201B2B] text-xs outline-none resize-none"
              />
              <div className="flex items-center justify-between">
                <Button type="submit" size="sm">
                  Save Gratitude
                </Button>
                {gratitudeSaved && (
                  <span className="text-[11px] font-bold text-[#4C7A57] dark:text-[#A8E6BA]">
                    Saved to My Space!
                  </span>
                )}
              </div>
            </form>
          </Card>
        </div>
      </div>

      {/* Row 3: Curated Music & Soundscapes */}
      <section ref={musicSectionRef} aria-label="Curated Music and Soundscapes" className="pt-2">
        <MusicLibrarySection />
      </section>
    </div>
  );
}

export default TakeBreak;
