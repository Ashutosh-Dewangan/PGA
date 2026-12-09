import { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  BookOpen,
  Calendar,
  Loader2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { useAppData } from '../../hooks/useAppContexts';
import { MOOD_OPTIONS } from '../../data/seedData';
import { formatDateTime } from '../../utils/dateUtils';
import Card from '../common/Card';
import Button from '../common/Button';
import Modal from '../common/Modal';

export function Journal() {
  const {
    journalEntries,
    journalLoading,
    journalError,
    refreshJournal,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
  } = useAppData();

  const [search, setSearch] = useState('');
  const [moodFilter, setMoodFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('Calm');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return journalEntries.filter((entry) => {
      const matchesMood = moodFilter === 'All' || entry.mood === moodFilter;
      const matchesQuery =
        !q ||
        entry.title.toLowerCase().includes(q) ||
        entry.content.toLowerCase().includes(q);
      return matchesMood && matchesQuery;
    });
  }, [journalEntries, search, moodFilter]);

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setMood('Calm');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (entry) => {
    setEditingId(entry.id);
    setTitle(entry.title);
    setContent(entry.content);
    setMood(entry.mood || 'Calm');
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Please add a title for your journal entry.');
      return;
    }
    if (!content.trim()) {
      setFormError('Please write a few thoughts before saving.');
      return;
    }

    setFormError('');
    setSaving(true);
    try {
      const res = editingId
        ? await updateJournalEntry(editingId, {
            title: title.trim(),
            content: content.trim(),
            mood,
          })
        : await addJournalEntry({ title, content, mood });

      if (!res?.ok) {
        setFormError(res?.error || 'Could not save journal entry.');
        return;
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (busyId === id) return;
    setBusyId(id);
    try {
      await deleteJournalEntry(id);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {journalError && (
        <div
          role="alert"
          className="rounded-2xl px-4 py-3 bg-[#F6BCBA]/35 border border-[#F6BCBA] flex items-center justify-between gap-3 text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            {journalError}
          </span>
          <Button size="sm" variant="secondary" onClick={refreshJournal}>
            <RefreshCw size={13} /> Retry
          </Button>
        </div>
      )}

      <Card padding="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E7E98]"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search journal entries..."
                aria-label="Search journal entries"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#C8A8E9]/30 bg-white/80 dark:bg-[#201B2B] text-xs sm:text-sm outline-none"
              />
            </div>

            <select
              value={moodFilter}
              onChange={(e) => setMoodFilter(e.target.value)}
              aria-label="Filter journal by mood"
              className="px-3 py-2 rounded-xl border border-[#C8A8E9]/30 bg-white/80 dark:bg-[#201B2B] text-xs font-semibold outline-none"
            >
              <option value="All">All Moods</option>
              {MOOD_OPTIONS.map((m) => (
                <option key={m.id} value={m.label}>
                  {m.emoji} {m.label}
                </option>
              ))}
            </select>
          </div>

          <Button onClick={openCreate}>
            <Plus size={16} /> New Journal Entry
          </Button>
        </div>
      </Card>

      {journalLoading && journalEntries.length === 0 ? (
        <Card className="text-center py-12">
          <Loader2
            size={24}
            className="animate-spin mx-auto mb-3 text-[#76569A] dark:text-[#E3AADD]"
          />
          <p className="text-xs font-semibold text-[#8E7E98] dark:text-[#C3B3CD] m-0">
            Loading your private journal...
          </p>
        </Card>
      ) : filteredEntries.length === 0 ? (
        <Card className="text-center py-12">
          <div className="w-12 h-12 rounded-2xl bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#76569A] dark:text-[#E3AADD] flex items-center justify-center mx-auto mb-3">
            <BookOpen size={22} />
          </div>
          <h3 className="text-base font-extrabold mb-1">
            {journalEntries.length === 0
              ? 'Your private journal is empty'
              : 'No entries match your filter'}
          </h3>
          <p className="text-xs text-[#8E7E98] dark:text-[#C3B3CD] max-w-md mx-auto mb-4">
            Capture thoughts, daily observations, or emotional check-ins privately in your account.
          </p>
          <Button onClick={openCreate}>Write First Entry</Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredEntries.map((entry) => {
            const moodMeta = MOOD_OPTIONS.find((m) => m.label === entry.mood);
            const isBusy = busyId === entry.id;
            return (
              <Card key={entry.id} className="flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-base font-extrabold text-[#483957] dark:text-[#F4E7F8] m-0">
                      {entry.title}
                    </h3>
                    <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#5E4B70] dark:text-[#E3AADD]">
                      {moodMeta?.emoji || '🌿'} {entry.mood}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-[#5E4B70] dark:text-[#D9CBE6] leading-relaxed whitespace-pre-line m-0">
                    {entry.content}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#C8A8E9]/20 text-[11px] text-[#8E7E98] dark:text-[#C3B3CD]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={12} /> {formatDateTime(entry.updatedAt || entry.createdAt)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEdit(entry)}
                      aria-label={`Edit ${entry.title}`}
                      className="p-1.5 rounded-lg hover:bg-[#F4E7F8] dark:hover:bg-[#3A2F4B] text-[#69577E] dark:text-[#C3B3CD] transition disabled:opacity-50"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(entry.id)}
                      aria-label={`Delete ${entry.title}`}
                      className="p-1.5 rounded-lg hover:bg-[#F2DDDC] dark:hover:bg-[#493241] text-[#9B3B3B] dark:text-[#F6BCBA] transition disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingId ? 'Edit Journal Entry' : 'New Private Journal Entry'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-2.5 rounded-xl bg-[#F6BCBA]/35 text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5]">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="journal-title" className="block text-xs font-bold mb-1">
              Title
            </label>
            <input
              id="journal-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give this reflection a brief title..."
              className="w-full px-3.5 py-2 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-bold mb-1.5">Current Mood</span>
            <div className="flex flex-wrap gap-1.5">
              {MOOD_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMood(m.label)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    mood === m.label
                      ? 'bg-[#C8A8E9] text-[#3A274B] border-transparent'
                      : 'bg-[#F4E7F8]/60 dark:bg-[#201B2B] border-[#C8A8E9]/25'
                  }`}
                >
                  {m.emoji} {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="journal-content" className="block text-xs font-bold mb-1">
              Private Reflection
            </label>
            <textarea
              id="journal-content"
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write freely without editing yourself..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none resize-y"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" disabled={saving} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save Entry'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Journal;
