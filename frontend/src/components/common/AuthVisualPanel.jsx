import { HeartHandshake, Target, BookOpen, Coffee } from 'lucide-react';
import BrandLogo from './BrandLogo';

const HIGHLIGHTS = [
  {
    icon: HeartHandshake,
    title: 'Emotional Clarity',
    text: 'Check in with your mood, reflect privately, and access verified Indian support directories.',
    bg: 'bg-[#F2DDDC]/80 dark:bg-[#3E2F46]',
  },
  {
    icon: Target,
    title: 'Calm Productivity',
    text: 'Track meaningful academic, career, and personal goals without overwhelming hustle.',
    bg: 'bg-[#F4E7F8]/85 dark:bg-[#352C47]',
  },
  {
    icon: BookOpen,
    title: 'Private Sanctuary',
    text: 'Keep daily reflections, journals, and notes neatly organized in one calming space.',
    bg: 'bg-[#C3C7F4]/55 dark:bg-[#2F314D]',
  },
  {
    icon: Coffee,
    title: 'Mindful Breaks',
    text: 'Guided breathing, Pomodoro timers, and quick grounding exercises whenever you need a reset.',
    bg: 'bg-[#F6BCBA]/55 dark:bg-[#493241]',
  },
];

export function AuthVisualPanel() {
  return (
    <div className="hidden lg:flex flex-col justify-between p-10 rounded-3xl bg-gradient-to-br from-[#F4E7F8] via-[#F2DDDC] to-[#C3C7F4] dark:from-[#2C233A] dark:via-[#392C4A] dark:to-[#242740] border border-white/70 dark:border-[#C8A8E9]/20 shadow-[0_12px_32px_rgba(91,65,112,0.12)] relative overflow-hidden">
      <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-[#E3AADD]/30 blur-2xl pointer-events-none" />
      <div className="absolute -bottom-20 -left-12 w-72 h-72 rounded-full bg-[#C8A8E9]/30 blur-2xl pointer-events-none" />

      <div className="relative z-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/75 dark:bg-[#201B2B]/70 text-xs font-bold text-[#6B4894] dark:text-[#E3AADD] mb-6 shadow-xs">
          <BrandLogo variant="icon" decorative className="w-4 h-4 shrink-0" />
          <span>PGA · PGuidesA Personal Guidance Platform</span>
        </div>
        <h2 className="text-3xl font-extrabold text-[#483957] dark:text-[#F4E7F8] leading-snug mb-3">
          A calmer way to guide your day, reflect, and grow.
        </h2>
        <p className="text-sm text-[#6E5C7E] dark:text-[#C3B3CD] max-w-md leading-relaxed">
          Built for Indian students, professionals, and everyday learners seeking emotional balance, structured goals, and thoughtful self-reflection.
        </p>
      </div>

      <div className="relative z-10 grid grid-cols-2 gap-3.5 my-8">
        {HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className={`${item.bg} rounded-2xl p-4 border border-white/60 dark:border-[#C8A8E9]/15 backdrop-blur-xs`}
            >
              <div className="w-8 h-8 rounded-xl bg-white/80 dark:bg-[#201B2B]/70 text-[#76569A] dark:text-[#E3AADD] flex items-center justify-center mb-2.5">
                <Icon size={17} />
              </div>
              <h3 className="text-sm font-extrabold text-[#483957] dark:text-[#F4E7F8] mb-1">
                {item.title}
              </h3>
              <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] leading-relaxed m-0">
                {item.text}
              </p>
            </div>
          );
        })}
      </div>

      <div className="relative z-10 flex items-center justify-between text-xs text-[#6E5C7E] dark:text-[#C3B3CD] pt-4 border-t border-[#C8A8E9]/25">
        <span>Prototype Mode · Data stays in your browser</span>
        <span className="font-bold text-[#6B4894] dark:text-[#E3AADD]">
          Calm · Practical · Private
        </span>
      </div>
    </div>
  );
}

export default AuthVisualPanel;
