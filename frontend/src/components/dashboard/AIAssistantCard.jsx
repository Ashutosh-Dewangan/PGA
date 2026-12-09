import { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, ArrowUpRight } from 'lucide-react';
import { useAppData, useRouter } from '../../hooks/useAppContexts';
import { sendCompanionMessage } from '../../services/aiService';

export function AIAssistantCard() {
const { conversations: storedConversations, setConversations } = useAppData();

const conversations = Array.isArray(storedConversations)
  ? storedConversations
  : [];
  const { navigate } = useRouter();
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef(null);

  const activeConv = conversations[0] || {
    id: 'conv-default',
    mode: 'guidance',
    messages: [
      {
        id: 'fallback-1',
        sender: 'ai',
        text: "Hey! What's on your mind today?",
        timestamp: new Date().toISOString(),
        isMock: true,
      },
    ],
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv.messages.length, isTyping]);

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isTyping) return;

    const userMsg = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    setInput('');
    setConversations((prev) => {
  const safePrev = Array.isArray(prev) ? prev : [];

  if (safePrev.length === 0) {
    return [
      {
        id: `conv-${Date.now()}`,
        title: trimmed.slice(0, 32),
        mode: 'guidance',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [userMsg],
      },
    ];
  }

  return safePrev.map((c, idx) =>
    idx === 0
      ? {
          ...c,
          updatedAt: new Date().toISOString(),
          messages: [...(Array.isArray(c.messages) ? c.messages : []), userMsg],
        }
      : c
  );
});

    setIsTyping(true);
    try {
      const response = await sendCompanionMessage({
        message: trimmed,
        mode: activeConv.mode || 'guidance',
        history: activeConv.messages,
      });

      const aiMsg = {
        id: `msg-${Date.now() + 1}`,
        sender: 'ai',
        text: response.text,
        timestamp: new Date().toISOString(),
        isMock: response.isMock,
      };

      setConversations((prev) =>
        prev.map((c, idx) =>
          idx === 0
            ? {
                ...c,
                updatedAt: new Date().toISOString(),
                messages: [...c.messages, aiMsg],
              }
            : c
        )
      );
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <section className="panel ai-panel">
      <div className="flex items-center justify-between mb-2">
        <h3 className="!mb-0">
          <Sparkles size={18} /> AI Assistant
        </h3>
        <button
          type="button"
          onClick={() => navigate('/companion')}
          className="text-[11px] font-bold text-[#76569A] dark:text-[#E3AADD] inline-flex items-center gap-0.5 hover:underline bg-transparent border-0"
        >
          Full Companion <ArrowUpRight size={13} />
        </button>
      </div>

      <div className="chat-area">
        {activeConv.messages.slice(-6).map((msg) => (
          <div key={msg.id} className={`chat-bubble ${msg.sender}`}>
            {msg.text}
          </div>
        ))}
        {isTyping && (
          <div className="chat-bubble ai opacity-75 italic">
            Thinking (demo response)...
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <form className="chat-input mt-2" onSubmit={handleSend}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type into your prompt..."
          aria-label="Quick prompt for AI Companion"
        />
        <button type="submit" aria-label="Send message" disabled={isTyping}>
          <Send size={17} />
        </button>
      </form>
    </section>
  );
}

export default AIAssistantCard;
