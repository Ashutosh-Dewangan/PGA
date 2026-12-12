import { useState, useEffect } from 'react';
import { Timer, Play, Pause, Repeat, ArrowUpRight } from 'lucide-react';
import { useAppData, useRouter } from '../../hooks/useAppContexts';

export function FocusTimer() {
  const { recordActivity } = useAppData();
  const { navigate } = useRouter();
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);

  const handleReset = () => {
    if (seconds >= 60) {
      recordActivity('focusSessions');
    }
    setRunning(false);
    setSeconds(0);
  };

  const time = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(
    seconds % 60
  ).padStart(2, '0')}`;

  return (
    <section className="panel timer-panel flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <h2 className="!mb-0">
          <Timer size={18} /> Focus Timer
        </h2>
        <button
          type="button"
          onClick={() => navigate('/break')}
          title="Open full Pomodoro timer"
          className="text-[11px] font-bold text-[#76569A] dark:text-[#E3AADD] inline-flex items-center gap-0.5 hover:underline bg-transparent border-0"
        >
          Pomodoro <ArrowUpRight size={13} />
        </button>
      </div>

      <div className="timer-content my-auto">
        <div className="timer-circle" aria-live="polite">
          <span>{time}</span>
        </div>

        <div className="timer-controls">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            aria-label={running ? 'Pause focus timer' : 'Start focus timer'}
          >
            {running ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset focus timer"
            title="Reset timer"
          >
            <Repeat size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}

export default FocusTimer;
