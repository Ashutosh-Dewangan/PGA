import { useRef, useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { AI_MODES } from '../../services/aiService';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';

export function ChatWindow({
  conversation,
  isTyping,
  onSendMessage,
}) {
  const scrollEndRef = useRef(null);
  const activeMode =
    AI_MODES.find((m) => m.id === conversation?.mode) || AI_MODES[1];

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation?.messages?.length, isTyping]);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 py-2">
        {(!conversation || conversation.messages.length === 0) ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F4E7F8] dark:bg-[#3A2F4B] flex items-center justify-center text-[#76569A] dark:text-[#E3AADD] mb-3">
              <Sparkles size={22} />
            </div>
            <h3 className="text-sm font-extrabold mb-1">Start a calm conversation</h3>
            <p className="text-xs text-[#8E7E98] dark:text-[#C3B3CD] max-w-sm">
              Pick a suggested starter below or write your own thought.
            </p>
          </div>
        ) : (
          conversation.messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} />
          ))
        )}

        {isTyping && (
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#C3C7F4] to-[#C8A8E9] text-white flex items-center justify-center">
              <Sparkles size={15} />
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-[#F4E7F8] dark:bg-[#3A2F4B] text-xs text-[#7D6C8C] dark:text-[#C3B3CD] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C8A8E9] animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#E3AADD] animate-bounce [animation-delay:0.15s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#C3C7F4] animate-bounce [animation-delay:0.3s]" />
              <span className="ml-1">Preparing demo response...</span>
            </div>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Suggested Starters */}
      <div className="pt-2 pb-2.5">
        <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E7E98] dark:text-[#C3B3CD] mb-1.5">
          Suggested Starters ({activeMode.shortLabel})
        </div>
        <div className="flex flex-wrap gap-1.5">
          {activeMode.starterPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isTyping}
              onClick={() => onSendMessage(prompt)}
              className="text-left text-[11px] font-semibold px-3 py-1.5 rounded-xl bg-[#F4E7F8]/80 dark:bg-[#3A2F4B]/80 hover:bg-[#F2DDDC] dark:hover:bg-[#4B3957] text-[#483957] dark:text-[#F4E7F8] border border-[#C8A8E9]/25 transition disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      <ChatInput onSend={onSendMessage} disabled={isTyping} />
    </div>
  );
}

export default ChatWindow;
