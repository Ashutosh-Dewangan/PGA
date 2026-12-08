import { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Pin,
  Edit3,
  Trash2,
  StickyNote,
} from 'lucide-react';
import { useAppData } from '../../hooks/useAppContexts';
import { formatDateTime } from '../../utils/dateUtils';
import Card from '../common/Card';
import Button from '../common/Button';
import Modal from '../common/Modal';

const NOTE_CATEGORIES = ['Personal', 'Productivity', 'Learning', 'Ideas', 'Reminders'];

export function Notes() {
  const { notes, addNote, updateNote, deleteNote } = useAppData();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Personal');
  const [pinned, setPinned] = useState(false);
  const [formError, setFormError] = useState('');

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...notes]
      .filter((n) => {
        const matchesCat = categoryFilter === 'All' || n.category === categoryFilter;
        const matchesQuery =
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.category.toLowerCase().includes(q);
        return matchesCat && matchesQuery;
      })
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [notes, search, categoryFilter]);

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setCategory('Personal');
    setPinned(false);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (note) => {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setCategory(note.category || 'Personal');
    setPinned(Boolean(note.pinned));
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Please enter a note title.');
      return;
    }
    if (!content.trim()) {
      setFormError('Please add some note content.');
      return;
    }

    if (editingId) {
      updateNote(editingId, {
        title: title.trim(),
        content: content.trim(),
        category,
        pinned,
      });
    } else {
      addNote({ title, content, category, pinned });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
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
                placeholder="Search notes or tags..."
                aria-label="Search notes"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#C8A8E9]/30 bg-white/80 dark:bg-[#201B2B] text-xs sm:text-sm outline-none"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter notes by category"
              className="px-3 py-2 rounded-xl border border-[#C8A8E9]/30 bg-white/80 dark:bg-[#201B2B] text-xs font-semibold outline-none"
            >
              <option value="All">All Categories</option>
              {NOTE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <Button onClick={openCreate}>
            <Plus size={16} /> New Note
          </Button>
        </div>
      </Card>

      {filteredNotes.length === 0 ? (
        <Card className="text-center py-12">
          <div className="w-12 h-12 rounded-2xl bg-[#F2DDDC] dark:bg-[#3A2F4B] text-[#76569A] dark:text-[#E3AADD] flex items-center justify-center mx-auto mb-3">
            <StickyNote size={22} />
          </div>
          <h3 className="text-base font-extrabold mb-1">No notes found</h3>
          <p className="text-xs text-[#8E7E98] dark:text-[#C3B3CD] mb-4">
            Save study reminders, ideas, or life checklists and pin the most important ones.
          </p>
          <Button onClick={openCreate}>Create Note</Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((note) => (
            <Card
              key={note.id}
              className={`flex flex-col justify-between gap-3 ${
                note.pinned
                  ? 'ring-2 ring-[#C8A8E9]/60 bg-gradient-to-br from-white/95 to-[#F4E7F8]/80 dark:from-[#342945] dark:to-[#2B2338]'
                  : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#C3C7F4]/45 dark:bg-[#3E355A] text-[#483957] dark:text-[#E6D6F3]">
                    {note.category}
                  </span>

                  <button
                    type="button"
                    onClick={() => updateNote(note.id, { pinned: !note.pinned })}
                    aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                    title={note.pinned ? 'Unpin note' : 'Pin important note'}
                    className={`p-1.5 rounded-lg transition ${
                      note.pinned
                        ? 'bg-[#E3AADD]/40 text-[#6B4894] dark:text-[#F4E7F8]'
                        : 'text-[#8E7E98] hover:bg-[#F4E7F8] dark:hover:bg-[#3A2F4B]'
                    }`}
                  >
                    <Pin size={14} />
                  </button>
                </div>

                <h3 className="text-sm font-extrabold mb-1.5 text-[#483957] dark:text-[#F4E7F8]">
                  {note.title}
                </h3>
                <p className="text-xs text-[#5E4B70] dark:text-[#D9CBE6] leading-relaxed whitespace-pre-line m-0">
                  {note.content}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#C8A8E9]/20 text-[10px] text-[#8E7E98] dark:text-[#C3B3CD]">
                <span>{formatDateTime(note.updatedAt || note.createdAt)}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(note)}
                    aria-label={`Edit ${note.title}`}
                    className="p-1.5 rounded-lg hover:bg-[#F4E7F8] dark:hover:bg-[#3A2F4B]"
                  >
                    <Edit3 size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNote(note.id)}
                    aria-label={`Delete ${note.title}`}
                    className="p-1.5 rounded-lg hover:bg-[#F2DDDC] dark:hover:bg-[#493241] text-[#9B3B3B] dark:text-[#F6BCBA]"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Note' : 'Create Note'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          {formError && (
            <div className="p-2.5 rounded-xl bg-[#F6BCBA]/35 text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5]">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="note-title" className="block text-xs font-bold mb-1">
              Title
            </label>
            <input
              id="note-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title..."
              className="w-full px-3.5 py-2 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[150px]">
              <label htmlFor="note-category" className="block text-xs font-bold mb-1">
                Category / Tag
              </label>
              <select
                id="note-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none"
              >
                {NOTE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer mt-5">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="accent-[#C8A8E9] w-4 h-4 rounded"
              />
              Pin important note
            </label>
          </div>

          <div>
            <label htmlFor="note-content" className="block text-xs font-bold mb-1">
              Content
            </label>
            <textarea
              id="note-content"
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your note..."
              className="w-full px-3.5 py-2 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none resize-y"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingId ? 'Save Note' : 'Add Note'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Notes;
