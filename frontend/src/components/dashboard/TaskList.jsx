import { useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2, Loader2, RefreshCw } from 'lucide-react';
import { useAppData } from '../../hooks/useAppContexts';

export function TaskList() {
  const {
    tasks,
    tasksLoading,
    tasksError,
    refreshTasks,
    toggleTask,
    addTask,
    deleteTask,
  } = useAppData();
  const [newTask, setNewTask] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState(null);
  const [localError, setLocalError] = useState('');

  const completedCount = tasks.filter((t) => t.done).length;

  const handleAdd = async (e) => {
    e.preventDefault();
    const trimmed = newTask.trim();
    if (!trimmed || submitting) return;

    setLocalError('');
    setSubmitting(true);
    try {
      const res = await addTask(trimmed);
      if (res?.ok) {
        setNewTask('');
      } else if (res?.error) {
        setLocalError(res.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (id) => {
    if (busyTaskId === id) return;
    setLocalError('');
    setBusyTaskId(id);
    try {
      const res = await toggleTask(id);
      if (res && !res.ok && res.error) {
        setLocalError(res.error);
      }
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleDelete = async (id) => {
    if (busyTaskId === id) return;
    setLocalError('');
    setBusyTaskId(id);
    try {
      const res = await deleteTask(id);
      if (res && !res.ok && res.error) {
        setLocalError(res.error);
      }
    } finally {
      setBusyTaskId(null);
    }
  };

  const displayError = localError || tasksError;

  return (
    <section className="panel tasks-panel flex flex-col justify-between">
      <div className="flex items-center justify-between mb-2">
        <h3 className="!mb-0">
          <CheckCircle2 size={18} /> Task List
        </h3>
        <form onSubmit={handleAdd} className="flex items-center gap-1">
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="Quick task..."
            aria-label="Add quick task"
            disabled={submitting}
            className="w-24 sm:w-28 px-2 py-1 text-[10px] rounded-lg border border-[#C8A8E9]/35 bg-white/80 dark:bg-[#201B2B] outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            aria-label="Add task"
            disabled={submitting || !newTask.trim()}
            className="w-6 h-6 rounded-lg bg-[#C8A8E9] text-white flex items-center justify-center border-0 disabled:opacity-50"
          >
            {submitting ? <Loader2 size={12} className="animate-spin" /> : <Plus size={13} />}
          </button>
        </form>
      </div>

      {displayError && (
        <div className="flex items-center justify-between gap-2 px-2 py-1 mb-1 rounded-lg bg-[#F6BCBA]/35 text-[10px] font-semibold text-[#7A2828] dark:text-[#FFD6D5]">
          <span className="truncate">{displayError}</span>
          <button
            type="button"
            onClick={() => {
              setLocalError('');
              refreshTasks();
            }}
            aria-label="Retry loading tasks"
            className="shrink-0 p-0.5 bg-transparent border-0 text-inherit hover:opacity-75"
          >
            <RefreshCw size={11} />
          </button>
        </div>
      )}

      <div className="task-content">
        <div className="task-ring" aria-label={`${completedCount} of ${tasks.length} tasks done`}>
          <span>
            {completedCount}/{tasks.length}
          </span>
        </div>

        <div className="task-items max-h-[104px] overflow-y-auto pr-1">
          <strong>Pending / Done</strong>
          {tasksLoading && tasks.length === 0 ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#8E7E98]">
              <Loader2 size={12} className="animate-spin" /> Loading tasks...
            </span>
          ) : tasks.length === 0 ? (
            <span className="text-[11px] text-[#8E7E98]">No tasks yet — add one above.</span>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="group flex items-center justify-between gap-1">
                <button
                  type="button"
                  disabled={busyTaskId === task.id}
                  className={`task-item flex-1 min-w-0 ${task.done ? 'completed' : ''}`}
                  onClick={() => handleToggle(task.id)}
                >
                  {task.done ? (
                    <CheckCircle2 size={15} className="shrink-0" />
                  ) : (
                    <Circle size={15} className="shrink-0" />
                  )}
                  <span className="truncate">{task.text}</span>
                </button>
                <button
                  type="button"
                  disabled={busyTaskId === task.id}
                  onClick={() => handleDelete(task.id)}
                  aria-label={`Delete task ${task.text}`}
                  className="opacity-60 group-hover:opacity-100 p-0.5 rounded text-[#8E7E98] hover:text-[#9B3B3B] dark:hover:text-[#F6BCBA] bg-transparent border-0 shrink-0 transition"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

export default TaskList;
