import { useState } from 'react';
import { Send } from 'lucide-react';

export function ChatInput({ onSend, disabled = false, placeholder }) {
  const [value, setValue] = useState('');

  const submitMessage = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitMessage();
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submitMessage();
      }}
      className="flex items-end gap-2 p-2 rounded-2xl bg-white dark:bg-[#201B2B] border border-[#C8A8E9]/35 shadow-xs"
    >
      <textarea
        rows={1}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        placeholder={placeholder || 'Share what is on your mind... (Press Enter to send)'}
        aria-label="Message AI Companion"
        className="flex-1 resize-none bg-transparent border-0 outline-none px-2.5 py-2 text-xs sm:text-sm text-[#483957] dark:text-[#F4E7F8] max-h-28"
      />
      <button
        type="submit"
        disabled={disabled || !value.trim()}
        aria-label="Send message"
        className="p-2.5 rounded-xl bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B] disabled:opacity-45 hover:brightness-95 transition shrink-0"
      >
        <Send size={17} />
      </button>
    </form>
  );
}

export default ChatInput;
