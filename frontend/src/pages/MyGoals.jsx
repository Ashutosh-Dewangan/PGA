import { useState, useMemo, useRef } from 'react';
import {
  Target,
  Plus,
  CheckCircle2,
  Circle,
  Edit3,
  Trash2,
  Calendar,
  Flag,
  Search,
  Loader2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { useAppData } from '../hooks/useAppContexts';
import { GOAL_CATEGORIES } from '../data/seedData';
import { formatDate } from '../utils/dateUtils';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';

const PRIORITY_STYLES = {
  High: 'bg-[#F6BCBA]/55 text-[#7A2828] dark:text-[#FFD6D5]',
  Medium: 'bg-[#E3AADD]/40 text-[#5C366B] dark:text-[#F4E7F8]',
  Low: 'bg-[#C3C7F4]/55 text-[#3B4275] dark:text-[#D9DCFF]',
};

function MyGoals() {
  const {
    goals,
    goalsLoading,
    goalsError,
    refreshGoals,
    addGoal,
    updateGoal,
    deleteGoal,
  } = useAppData();

  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Personal');
  const [priority, setPriority] = useState('Medium');
  const [deadline, setDeadline] = useState('');
  const [progress, setProgress] = useState(0);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyGoalId, setBusyGoalId] = useState(null);
  const [progressDrafts, setProgressDrafts] = useState({});
  const sliderTimersRef = useRef({});

  const stats = useMemo(() => {
    const total = goals.length;
    const completed = goals.filter((g) => g.completed).length;
    const active = total - completed;
    const completionPct = total
      ? Math.round(
          goals.reduce((acc, g) => acc + (g.completed ? 100 : g.progress || 0), 0) /
            total
        )
      : 0;
    return { total, completed, active, completionPct };
  }, [goals]);

  const filteredGoals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return goals.filter((g) => {
      const matchesStatus =
        statusFilter === 'All' ||
        (statusFilter === 'Completed' && g.completed) ||
        (statusFilter === 'Active' && !g.completed);
      const matchesCat = categoryFilter === 'All' || g.category === categoryFilter;
      const matchesSearch =
        !q ||
        g.title.toLowerCase().includes(q) ||
        (g.description || '').toLowerCase().includes(q);
      return matchesStatus && matchesCat && matchesSearch;
    });
  }, [goals, statusFilter, categoryFilter, search]);

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCategory('Personal');
    setPriority('Medium');
    setDeadline('');
    setProgress(0);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (goal) => {
    setEditingId(goal.id);
    setTitle(goal.title);
    setDescription(goal.description || '');
    setCategory(goal.category || 'Personal');
    setPriority(goal.priority || 'Medium');
    setDeadline(goal.deadline || '');
    setProgress(goal.progress ?? 0);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Please enter a goal title.');
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      deadline,
      progress: Number(progress),
      completed: Number(progress) >= 100,
    };

    setFormError('');
    setSaving(true);
    try {
      const res = editingId
        ? await updateGoal(editingId, payload)
        : await addGoal(payload);

      if (!res?.ok) {
        setFormError(res?.error || 'Could not save goal. Please try again.');
        return;
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCompleted = async (goal) => {
    if (busyGoalId === goal.id) return;
    setBusyGoalId(goal.id);
    try {
      await updateGoal(goal.id, { completed: !goal.completed });
    } finally {
      setBusyGoalId(null);
    }
  };

  const handleDeleteGoal = async (goalId) => {
    if (busyGoalId === goalId) return;
    setBusyGoalId(goalId);
    try {
      await deleteGoal(goalId);
    } finally {
      setBusyGoalId(null);
    }
  };

  const handleProgressChange = (goalId, nextProgress) => {
    setProgressDrafts((prev) => ({ ...prev, [goalId]: nextProgress }));

    if (sliderTimersRef.current[goalId]) {
      clearTimeout(sliderTimersRef.current[goalId]);
    }

    sliderTimersRef.current[goalId] = setTimeout(async () => {
      delete sliderTimersRef.current[goalId];
      await updateGoal(goalId, { progress: nextProgress });
      setProgressDrafts((prev) => {
        const copy = { ...prev };
        delete copy[goalId];
        return copy;
      });
    }, 300);
  };

  return (
    <div className="space-y-5">
      {goalsError && (
        <div
          role="alert"
          className="rounded-2xl px-4 py-3 bg-[#F6BCBA]/35 border border-[#F6BCBA] flex items-center justify-between gap-3 text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            {goalsError}
          </span>
          <Button size="sm" variant="secondary" onClick={refreshGoals}>
            <RefreshCw size={13} /> Retry
          </Button>
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card padding="p-4" className="bg-gradient-to-br from-white/90 to-[#F4E7F8]/90 dark:from-[#30273D] dark:to-[#3A2D49]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8E7E98] dark:text-[#C3B3CD]">
            Total Goals
          </span>
          <div className="text-2xl font-extrabold mt-1">{stats.total}</div>
        </Card>

        <Card padding="p-4" className="bg-gradient-to-br from-white/90 to-[#C3C7F4]/45 dark:from-[#30273D] dark:to-[#2C314D]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8E7E98] dark:text-[#C3B3CD]">
            Active Goals
          </span>
          <div className="text-2xl font-extrabold mt-1">{stats.active}</div>
        </Card>

        <Card padding="p-4" className="bg-gradient-to-br from-white/90 to-[#F2DDDC]/80 dark:from-[#30273D] dark:to-[#453143]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8E7E98] dark:text-[#C3B3CD]">
            Completed Goals
          </span>
          <div className="text-2xl font-extrabold mt-1">{stats.completed}</div>
        </Card>

        <Card padding="p-4" className="bg-gradient-to-br from-white/90 to-[#E3AADD]/40 dark:from-[#30273D] dark:to-[#473052]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8E7E98] dark:text-[#C3B3CD]">
              Overall Progress
            </span>
            <span className="text-sm font-extrabold text-[#6B4894] dark:text-[#E3AADD]">
              {stats.completionPct}%
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white/80 dark:bg-[#201B2B] overflow-hidden mt-3">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] transition-all duration-300"
              style={{ width: `${stats.completionPct}%` }}
            />
          </div>
        </Card>
      </div>

      {/* Filters + Add Goal */}
      <Card padding="p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {['All', 'Active', 'Completed'].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                  statusFilter === status
                    ? 'bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B]'
                    : 'bg-[#F4E7F8]/70 dark:bg-[#201B2B] text-[#69577E] dark:text-[#C3B3CD]'
                }`}
              >
                {status}
              </button>
            ))}

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter goals by category"
              className="px-3 py-1.5 rounded-xl border border-[#C8A8E9]/30 bg-white/80 dark:bg-[#201B2B] text-xs font-semibold outline-none"
            >
              <option value="All">All Categories</option>
              {GOAL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8E7E98]"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search goals..."
                aria-label="Search goals"
                className="w-full sm:w-52 pl-8 pr-3 py-2 rounded-xl border border-[#C8A8E9]/30 bg-white/80 dark:bg-[#201B2B] text-xs outline-none"
              />
            </div>

            <Button onClick={openCreate}>
              <Plus size={16} /> Add Goal
            </Button>
          </div>
        </div>
      </Card>

      {/* Goals Grid */}
      {goalsLoading && goals.length === 0 ? (
        <Card className="text-center py-12">
          <Loader2
            size={24}
            className="animate-spin mx-auto mb-3 text-[#76569A] dark:text-[#E3AADD]"
          />
          <p className="text-xs font-semibold text-[#8E7E98] dark:text-[#C3B3CD] m-0">
            Loading your goals...
          </p>
        </Card>
      ) : filteredGoals.length === 0 ? (
        <Card className="text-center py-12">
          <div className="w-12 h-12 rounded-2xl bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#76569A] dark:text-[#E3AADD] flex items-center justify-center mx-auto mb-3">
            <Target size={22} />
          </div>
          <h3 className="text-base font-extrabold mb-1">
            {goals.length === 0 ? 'No goals created yet' : 'No goals match these filters'}
          </h3>
          <p className="text-xs text-[#8E7E98] dark:text-[#C3B3CD] mb-4">
            Break your aspirations into clear Academic, Career, Fitness, or Personal goals.
          </p>
          <Button onClick={openCreate}>Create a Goal</Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGoals.map((goal) => {
            const displayedProgress = progressDrafts[goal.id] ?? goal.progress;
            const isBusy = busyGoalId === goal.id;

            return (
              <Card key={goal.id} className="flex flex-col justify-between gap-3.5">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#5E4B70] dark:text-[#E3AADD]">
                        {goal.category}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                          PRIORITY_STYLES[goal.priority] || PRIORITY_STYLES.Medium
                        }`}
                      >
                        <Flag size={10} /> {goal.priority}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleCompleted(goal)}
                      aria-label={
                        goal.completed
                          ? `Mark "${goal.title}" active`
                          : `Mark "${goal.title}" completed`
                      }
                      className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-xl transition disabled:opacity-50 ${
                        goal.completed
                          ? 'bg-[#C3C7F4]/50 text-[#3B4275] dark:text-[#E6E8FF]'
                          : 'bg-[#F4E7F8]/80 dark:bg-[#201B2B] text-[#69577E] dark:text-[#C3B3CD] hover:bg-[#E3AADD]/30'
                      }`}
                    >
                      {goal.completed ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                      {goal.completed ? 'Completed' : 'Mark Done'}
                    </button>
                  </div>

                  <h3
                    className={`text-base font-extrabold mb-1 ${
                      goal.completed ? 'line-through opacity-70' : ''
                    }`}
                  >
                    {goal.title}
                  </h3>

                  {goal.description && (
                    <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] m-0 leading-relaxed">
                      {goal.description}
                    </p>
                  )}
                </div>

                <div className="space-y-2.5 pt-2 border-t border-[#C8A8E9]/20">
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                      <span>Progress</span>
                      <span>{displayedProgress}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#F4E7F8] dark:bg-[#201B2B] overflow-hidden mb-1.5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] transition-all duration-300"
                        style={{ width: `${displayedProgress}%` }}
                      />
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={displayedProgress}
                      onChange={(e) =>
                        handleProgressChange(goal.id, Number(e.target.value))
                      }
                      aria-label={`Update progress for ${goal.title}`}
                      className="w-full accent-[#C8A8E9] cursor-pointer h-1.5"
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#8E7E98] dark:text-[#C3B3CD]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={12} />
                      {goal.deadline ? `Due ${formatDate(goal.deadline)}` : 'No deadline set'}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEdit(goal)}
                        aria-label={`Edit goal ${goal.title}`}
                        className="p-1.5 rounded-lg hover:bg-[#F4E7F8] dark:hover:bg-[#3A2F4B] disabled:opacity-50"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDeleteGoal(goal.id)}
                        aria-label={`Delete goal ${goal.title}`}
                        className="p-1.5 rounded-lg hover:bg-[#F2DDDC] dark:hover:bg-[#493241] text-[#9B3B3B] dark:text-[#F6BCBA] disabled:opacity-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingId ? 'Edit Goal' : 'Create New Goal'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          {formError && (
            <div className="p-2.5 rounded-xl bg-[#F6BCBA]/35 text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5]">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="goal-title" className="block text-xs font-bold mb-1">
              Goal Title
            </label>
            <input
              id="goal-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Complete semester project milestone"
              className="w-full px-3.5 py-2 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none"
            />
          </div>

          <div>
            <label htmlFor="goal-desc" className="block text-xs font-bold mb-1">
              Description (optional)
            </label>
            <textarea
              id="goal-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key steps or why this matters..."
              className="w-full px-3.5 py-2 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="goal-cat" className="block text-xs font-bold mb-1">
                Category
              </label>
              <select
                id="goal-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-xs font-semibold outline-none"
              >
                {GOAL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="goal-priority" className="block text-xs font-bold mb-1">
                Priority
              </label>
              <select
                id="goal-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-xs font-semibold outline-none"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div>
              <label htmlFor="goal-deadline" className="block text-xs font-bold mb-1">
                Deadline
              </label>
              <input
                id="goal-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-xs outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-bold mb-1">
              <label htmlFor="goal-progress">Initial Progress</label>
              <span>{progress}%</span>
            </div>
            <input
              id="goal-progress"
              type="range"
              min="0"
              max="100"
              step="5"
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full accent-[#C8A8E9]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" disabled={saving} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Goal'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default MyGoals;
