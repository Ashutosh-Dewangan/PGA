import { Sparkles, User } from 'lucide-react';
import { formatTime } from '../../utils/dateUtils';

export function ChatMessage({ message }) {
  const isUser = message.sender === 'user';

  return (
    <div className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#C3C7F4] to-[#C8A8E9] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
          <Sparkles size={15} />
        </div>
      )}

      <div className={`max-w-[82%] sm:max-w-[74%] space-y-1 ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div
          className={`px-4 py-3 rounded-2xl text-xs sm:text-[13px] leading-relaxed whitespace-pre-line shadow-xs ${
            isUser
              ? 'bg-gradient-to-r from-[#F2DDDC] to-[#F6BCBA]/85 dark:from-[#5D3F59] dark:to-[#6E455B] text-[#483957] dark:text-[#F4E7F8] rounded-tr-sm'
              : 'bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#483957] dark:text-[#F4E7F8] border border-[#C8A8E9]/25 rounded-tl-sm'
          }`}
        >
          {message.text}
        </div>

        <div className="flex items-center gap-2 px-1 text-[10px] text-[#8E7E98] dark:text-[#C3B3CD]">
          <span>{formatTime(message.timestamp)}</span>
          {!isUser && message.isMock && (
            <span className="px-1.5 py-0.2 rounded bg-white/70 dark:bg-[#201B2B]/70 border border-[#C8A8E9]/25 font-semibold">
              Mock Demo Reply
            </span>
          )}
        </div>
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-xl bg-[#F2DDDC] dark:bg-[#493A5E] text-[#483957] dark:text-[#F4E7F8] flex items-center justify-center shrink-0 mt-0.5">
          <User size={15} />
        </div>
      )}
    </div>
  );
}

export default ChatMessage;
