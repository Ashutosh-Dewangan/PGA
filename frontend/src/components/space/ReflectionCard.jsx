import { useState } from 'react';
import {
  Sparkles,
  Check,
  Heart,
  Sun,
  Compass,
  Smile,
  Loader2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { useAppData } from '../../hooks/useAppContexts';
import { getTodayISO, formatDate } from '../../utils/dateUtils';
import Card from '../common/Card';
import Button from '../common/Button';

export function ReflectionCard() {
  const {
    reflections,
    reflectionsLoading,
    reflectionsError,
    refreshReflections,
    saveReflection,
  } = useAppData();
  const todayISO = getTodayISO();

  const existingToday = reflections.find((r) => r.date === todayISO);

  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [savedBanner, setSavedBanner] = useState(false);

  const gratitude = draft?.gratitude ?? existingToday?.gratitude ?? '';
  const wentWell = draft?.wentWell ?? existingToday?.wentWell ?? '';
  const couldImprove = draft?.couldImprove ?? existingToday?.couldImprove ?? '';
  const feelingToday = draft?.feelingToday ?? existingToday?.feelingToday ?? '';

  const updateField = (field, value) => {
    setDraft((prev) => ({
      gratitude: prev?.gratitude ?? existingToday?.gratitude ?? '',
      wentWell: prev?.wentWell ?? existingToday?.wentWell ?? '',
      couldImprove: prev?.couldImprove ?? existingToday?.couldImprove ?? '',
      feelingToday: prev?.feelingToday ?? existingToday?.feelingToday ?? '',
      [field]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaveError('');
    setSavedBanner(false);
    setSaving(true);
    try {
      const res = await saveReflection({
        date: todayISO,
        gratitude: gratitude.trim(),
        wentWell: wentWell.trim(),
        couldImprove: couldImprove.trim(),
        feelingToday: feelingToday.trim(),
      });
      if (!res?.ok) {
        setSaveError(res?.error || 'Could not save reflection.');
        return;
      }
      setDraft(null);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2600);
    } finally {
      setSaving(false);
    }
  };

  const pastReflections = reflections.filter((r) => r.date !== todayISO);

  return (
    <div className="space-y-4">
      {reflectionsError && (
        <div
          role="alert"
          className="rounded-2xl px-4 py-3 bg-[#F6BCBA]/35 border border-[#F6BCBA] flex items-center justify-between gap-3 text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            {reflectionsError}
          </span>
          <Button size="sm" variant="secondary" onClick={refreshReflections}>
            <RefreshCw size={13} /> Retry
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-4 items-start">
        <Card gradient>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#76569A] dark:text-[#E3AADD]">
                Today · {formatDate(todayISO)}
              </span>
              <h3 className="text-lg font-extrabold m-0">Daily Reflection Prompts</h3>
            </div>
            {savedBanner && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/85 dark:bg-[#201B2B] text-xs font-bold text-[#4C7A57] dark:text-[#A8E6BA]">
                <Check size={14} /> Saved!
              </span>
            )}
          </div>

          {saveError && (
            <div className="mb-3 p-2.5 rounded-xl bg-[#F6BCBA]/35 text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5]">
              {saveError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="ref-gratitude"
                className="flex items-center gap-1.5 text-xs font-extrabold mb-1.5"
              >
                <Heart size={14} className="text-[#9E5278] dark:text-[#F6BCBA]" />
                Gratitude — One thing I appreciate today
              </label>
              <textarea
                id="ref-gratitude"
                rows={2}
                value={gratitude}
                onChange={(e) => updateField('gratitude', e.target.value)}
                placeholder="A person, quiet moment, cup of tea, or small comfort..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/80 dark:border-[#C8A8E9]/25 bg-white/85 dark:bg-[#201B2B]/85 text-xs sm:text-sm outline-none resize-none"
              />
            </div>

            <div>
              <label
                htmlFor="ref-went-well"
                className="flex items-center gap-1.5 text-xs font-extrabold mb-1.5"
              >
                <Sun size={14} className="text-[#76569A] dark:text-[#E3AADD]" />
                What went well today?
              </label>
              <textarea
                id="ref-went-well"
                rows={2}
                value={wentWell}
                onChange={(e) => updateField('wentWell', e.target.value)}
                placeholder="Even a 15-minute focused effort or kind boundary counts..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/80 dark:border-[#C8A8E9]/25 bg-white/85 dark:bg-[#201B2B]/85 text-xs sm:text-sm outline-none resize-none"
              />
            </div>

            <div>
              <label
                htmlFor="ref-improve"
                className="flex items-center gap-1.5 text-xs font-extrabold mb-1.5"
              >
                <Compass size={14} className="text-[#5E65A3] dark:text-[#C3C7F4]" />
                What could be improved tomorrow?
              </label>
              <textarea
                id="ref-improve"
                rows={2}
                value={couldImprove}
                onChange={(e) => updateField('couldImprove', e.target.value)}
                placeholder="One gentle adjustment rather than harsh self-criticism..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/80 dark:border-[#C8A8E9]/25 bg-white/85 dark:bg-[#201B2B]/85 text-xs sm:text-sm outline-none resize-none"
              />
            </div>

            <div>
              <label
                htmlFor="ref-feeling"
                className="flex items-center gap-1.5 text-xs font-extrabold mb-1.5"
              >
                <Smile size={14} className="text-[#76569A] dark:text-[#C8A8E9]" />
                What am I feeling today?
              </label>
              <input
                id="ref-feeling"
                type="text"
                value={feelingToday}
                onChange={(e) => updateField('feelingToday', e.target.value)}
                placeholder="e.g., Calm, slightly tired, hopeful about tomorrow..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/80 dark:border-[#C8A8E9]/25 bg-white/85 dark:bg-[#201B2B]/85 text-xs sm:text-sm outline-none"
              />
            </div>

            <Button type="submit" size="lg" disabled={saving} className="w-full sm:w-auto">
              <Sparkles size={16} /> {saving ? 'Saving...' : "Save Today's Reflection"}
            </Button>
          </form>
        </Card>

        <Card>
          <h3 className="text-sm font-extrabold mb-3">Past Reflections</h3>
          {reflectionsLoading && reflections.length === 0 ? (
            <div className="py-8 text-center">
              <Loader2
                size={20}
                className="animate-spin mx-auto mb-2 text-[#76569A] dark:text-[#E3AADD]"
              />
              <p className="text-xs text-[#8E7E98] dark:text-[#C3B3CD] m-0">
                Loading reflections...
              </p>
            </div>
          ) : pastReflections.length === 0 ? (
            <p className="text-xs text-[#8E7E98] dark:text-[#C3B3CD] py-6 text-center m-0">
              Your saved daily reflections from previous days will appear here.
            </p>
          ) : (
            <div className="space-y-3 max-h-[430px] overflow-y-auto pr-1">
              {pastReflections.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-[#F4E7F8]/70 dark:bg-[#201B2B]/70 border border-[#C8A8E9]/25 space-y-1.5 text-xs"
                >
                  <div className="font-extrabold text-[#76569A] dark:text-[#E3AADD]">
                    {formatDate(item.date)}
                  </div>
                  {item.gratitude && (
                    <p className="m-0">
                      <strong>Gratitude:</strong> {item.gratitude}
                    </p>
                  )}
                  {item.wentWell && (
                    <p className="m-0">
                      <strong>Went well:</strong> {item.wentWell}
                    </p>
                  )}
                  {item.couldImprove && (
                    <p className="m-0">
                      <strong>Improve:</strong> {item.couldImprove}
                    </p>
                  )}
                  {item.feelingToday && (
                    <p className="m-0">
                      <strong>Feeling:</strong> {item.feelingToday}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export default ReflectionCard;
