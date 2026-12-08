import { Plus, Trash2, MessageSquare } from 'lucide-react';
import { formatDateTime } from '../../utils/dateUtils';
import { AI_MODES } from '../../services/aiService';

export function ChatHistory({
  conversations,
  activeId,
  onSelect,
  onNewChat,
  onDelete,
}) {
  return (
    <aside className="rounded-2xl bg-white/80 dark:bg-[#30273D]/90 border border-white/80 dark:border-[#C8A8E9]/20 p-4 shadow-[0_5px_18px_rgba(91,65,112,0.09)] flex flex-col h-full">
      <button
        type="button"
        onClick={onNewChat}
        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B] text-xs font-extrabold shadow-sm hover:brightness-95 transition mb-4"
      >
        <Plus size={16} /> New Conversation
      </button>

      <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#8E7E98] dark:text-[#C3B3CD] mb-2">
        Recent Chats ({conversations.length})
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {conversations.map((conv) => {
          const isActive = conv.id === activeId;
          const modeLabel =
            AI_MODES.find((m) => m.id === conv.mode)?.shortLabel || 'Guidance';
          return (
            <div
              key={conv.id}
              className={`group flex items-start justify-between gap-2 p-2.5 rounded-xl border transition cursor-pointer ${
                isActive
                  ? 'bg-[#F4E7F8] dark:bg-[#3E3152] border-[#C8A8E9]/60 shadow-xs'
                  : 'bg-white/50 dark:bg-[#201B2B]/50 border-transparent hover:border-[#C8A8E9]/30'
              }`}
              onClick={() => onSelect(conv.id)}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <MessageSquare
                    size={13}
                    className="shrink-0 text-[#76569A] dark:text-[#E3AADD]"
                  />
                  <span className="text-xs font-bold truncate text-[#483957] dark:text-[#F4E7F8]">
                    {conv.title}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-[#8E7E98] dark:text-[#C3B3CD]">
                  <span className="px-1.5 py-0.5 rounded-md bg-[#F2DDDC]/80 dark:bg-[#4B3957] font-semibold">
                    {modeLabel}
                  </span>
                  <span className="truncate">{formatDateTime(conv.updatedAt)}</span>
                </div>
              </div>

              {conversations.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(conv.id);
                  }}
                  aria-label={`Delete conversation ${conv.title}`}
                  className="opacity-70 group-hover:opacity-100 p-1 rounded-lg text-[#8E7E98] hover:text-[#9B3B3B] hover:bg-[#F2DDDC]/60 transition"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}

export default ChatHistory;
