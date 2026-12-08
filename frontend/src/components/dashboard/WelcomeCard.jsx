import { Sparkles } from 'lucide-react';
import { useAuth } from '../../hooks/useAppContexts';
import { getTimeGreeting } from '../../utils/dateUtils';

export function WelcomeCard() {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'Ashu';

  return (
    <div className="rounded-2xl p-4 bg-gradient-to-r from-[#F4E7F8] via-[#F2DDDC] to-[#C3C7F4] dark:from-[#30273D] dark:to-[#3E3252] border border-white/75 dark:border-[#C8A8E9]/20 flex items-center justify-between gap-3">
      <div>
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#76569A] dark:text-[#E3AADD]">
          PGA Daily Guidance
        </span>
        <h2 className="text-base font-extrabold m-0">
          {getTimeGreeting()}, {firstName}
        </h2>
      </div>
      <Sparkles size={20} className="text-[#76569A] dark:text-[#E3AADD]" />
    </div>
  );
}

export default WelcomeCard;
