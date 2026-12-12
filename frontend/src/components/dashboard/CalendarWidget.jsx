import { CalendarDays } from 'lucide-react';
import { getMonthCalendarCells, formatDate } from '../../utils/dateUtils';
import { useAppData, useRouter } from '../../hooks/useAppContexts';

export function CalendarWidget() {
  const { goals: storedGoals } = useAppData();

const goals = Array.isArray(storedGoals) ? storedGoals : [];
  const { navigate } = useRouter();
  const { monthName, todayDate, cells } = getMonthCalendarCells(new Date());

  const upcomingGoals = goals
    .filter((g) => !g.completed && g.deadline)
    .slice(0, 2);

  return (
    <section className="panel calendar-panel">
      <div className="flex items-center justify-between mb-2">
        <h2 className="!mb-0">
          <CalendarDays size={18} /> {monthName}
        </h2>
        <button
          type="button"
          onClick={() => navigate('/goals')}
          className="text-[10px] font-bold text-[#76569A] dark:text-[#E3AADD] hover:underline bg-transparent border-0"
        >
          Goals
        </button>
      </div>

      <div className="calendar-content">
        <div className="calendar-mini">
          <div className="weekdays">
            {'SMTWTFS'.split('').map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>

          <div className="calendar-days">
            {cells.map((day, i) => (
              <span
                key={i}
                className={day === todayDate ? 'today font-bold' : ''}
              >
                {day || ''}
              </span>
            ))}
          </div>
        </div>

        <div className="events">
          <strong>Upcoming</strong>
          <p>
            <b>Today</b> — Personal Check-in
          </p>
          {upcomingGoals.length > 0 ? (
            upcomingGoals.map((g) => (
              <p key={g.id} className="truncate" title={g.title}>
                <b>{formatDate(g.deadline)}</b> — {g.title}
              </p>
            ))
          ) : (
            <p>
              <b>This Week</b> — Daily Reflection
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export default CalendarWidget;
