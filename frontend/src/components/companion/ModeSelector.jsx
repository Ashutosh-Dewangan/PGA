import { HeartHandshake, Compass, Zap } from 'lucide-react';
import { AI_MODES } from '../../services/aiService';

const MODE_ICONS = {
  emotional: HeartHandshake,
  guidance: Compass,
  productivity: Zap,
};

export function ModeSelector({ activeModeId, onSelectMode }) {
  const activeMode = AI_MODES.find((m) => m.id === activeModeId) || AI_MODES[1];

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="AI Companion modes">
        {AI_MODES.map((mode) => {
          const Icon = MODE_ICONS[mode.id] || Compass;
          const isActive = mode.id === activeMode.id;
          return (
            <button
              key={mode.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectMode(mode.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
                isActive
                  ? 'bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B] border-transparent shadow-sm'
                  : 'bg-white/75 dark:bg-[#201B2B]/70 text-[#5E4B70] dark:text-[#C3B3CD] border-[#C8A8E9]/25 hover:bg-[#F4E7F8] dark:hover:bg-[#3A2F4B]'
              }`}
            >
              <Icon size={15} />
              <span>{mode.label}</span>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-[#7D6C8C] dark:text-[#C3B3CD] m-0 leading-relaxed">
        <strong className="text-[#483957] dark:text-[#F4E7F8]">{activeMode.label}:</strong>{' '}
        {activeMode.description}
      </p>
    </div>
  );
}

export default ModeSelector;
