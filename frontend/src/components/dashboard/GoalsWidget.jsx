import { Target } from 'lucide-react';
import { useAppData, useRouter } from '../../hooks/useAppContexts';

export function GoalsWidget() {
  const { goals } = useAppData();
  const { navigate } = useRouter();

  const total = goals.length;
  const completed = goals.filter((g) => g.completed).length;
  const pct = total ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="rounded-2xl p-4 bg-white/80 dark:bg-[#30273D]/90 border border-white/80 dark:border-[#C8A8E9]/20">
      <div className="flex items-center justify-between mb-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
          <Target size={15} /> Active Goals
        </span>
        <button
          type="button"
          onClick={() => navigate('/goals')}
          className="text-[11px] font-bold text-[#76569A] dark:text-[#E3AADD] hover:underline bg-transparent border-0"
        >
          Manage ({pct}%)
        </button>
      </div>
      <div className="w-full h-2 rounded-full bg-[#F4E7F8] dark:bg-[#201B2B] overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD]"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default GoalsWidget;
