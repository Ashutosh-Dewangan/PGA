import { useState } from 'react';
import { BookOpen, StickyNote, Sparkles } from 'lucide-react';
import { useRouter } from '../hooks/useAppContexts';
import Journal from '../components/space/Journal';
import Notes from '../components/space/Notes';
import ReflectionCard from '../components/space/ReflectionCard';

const SPACE_TABS = [
  { id: 'journal', label: 'Journal', icon: BookOpen },
  { id: 'notes', label: 'Notes', icon: StickyNote },
  { id: 'reflection', label: 'Daily Reflection', icon: Sparkles },
];

function MySpace() {
  const { routeState } = useRouter();
  const initialTab =
    routeState?.tab && SPACE_TABS.some((t) => t.id === routeState.tab)
      ? routeState.tab
      : 'journal';
  const [activeTab, setActiveTab] = useState(initialTab);

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="My Space sections"
        className="inline-flex flex-wrap gap-2 p-1.5 rounded-2xl bg-white/75 dark:bg-[#30273D]/90 border border-white/80 dark:border-[#C8A8E9]/20 shadow-xs"
      >
        {SPACE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                isActive
                  ? 'bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B] shadow-xs'
                  : 'text-[#69577E] dark:text-[#C3B3CD] hover:bg-[#F4E7F8] dark:hover:bg-[#3A2F4B]'
              }`}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'journal' && <Journal />}
      {activeTab === 'notes' && <Notes />}
      {activeTab === 'reflection' && <ReflectionCard />}
    </div>
  );
}

export default MySpace;
