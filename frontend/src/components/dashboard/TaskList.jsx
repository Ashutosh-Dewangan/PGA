import { useState } from 'react';
import { CheckCircle2, Circle, Plus } from 'lucide-react';
import { useAppData } from '../../hooks/useAppContexts';

export function TaskList() {
  const { tasks, toggleTask, addTask } = useAppData();
  const [newTask, setNewTask] = useState('');

  const completedCount = tasks.filter((t) => t.done).length;

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    addTask(newTask);
    setNewTask('');
  };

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
            className="w-24 sm:w-28 px-2 py-1 text-[10px] rounded-lg border border-[#C8A8E9]/35 bg-white/80 dark:bg-[#201B2B] outline-none"
          />
          <button
            type="submit"
            aria-label="Add task"
            className="w-6 h-6 rounded-lg bg-[#C8A8E9] text-white flex items-center justify-center border-0"
          >
            <Plus size={13} />
          </button>
        </form>
      </div>

      <div className="task-content">
        <div className="task-ring" aria-label={`${completedCount} of ${tasks.length} tasks done`}>
          <span>
            {completedCount}/{tasks.length}
          </span>
        </div>

        <div className="task-items max-h-[104px] overflow-y-auto pr-1">
          <strong>Pending / Done</strong>
          {tasks.length === 0 ? (
            <span className="text-[11px] text-[#8E7E98]">No tasks yet — add one above.</span>
          ) : (
            tasks.map((task) => (
              <button
                key={task.id}
                type="button"
                className={`task-item ${task.done ? 'completed' : ''}`}
                onClick={() => toggleTask(task.id)}
              >
                {task.done ? <CheckCircle2 size={15} className="shrink-0" /> : <Circle size={15} className="shrink-0" />}
                <span className="truncate">{task.text}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

export default TaskList;
