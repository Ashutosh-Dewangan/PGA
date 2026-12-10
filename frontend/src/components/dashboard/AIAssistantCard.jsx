import { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, ArrowUpRight, Loader2 } from 'lucide-react';
import { useAppData, useAuth, useRouter } from '../../hooks/useAppContexts';
import { sendCompanionMessage } from '../../services/aiService';

export function AIAssistantCard() {
  const { accessToken } = useAuth();
  const {
    conversations,
    conversationsLoading,
    createConversation,
    updateConversation,
    appendChatMessage,
    companionContextPrefs,
  } = useAppData();
  const { navigate } = useRouter();
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const chatEndRef = useRef(null);
  const sendingRef = useRef(false);

  const safeConversations = Array.isArray(conversations) ? conversations : [];
  const activeConv = safeConversations[0] || {
    id: null,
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
    if (!trimmed || isTyping || sendingRef.current) return;

    sendingRef.current = true;
    setErrorMsg('');
    setInput('');

    let targetConv = safeConversations[0] || null;

    try {
      if (!targetConv) {
        const createdRes = await createConversation({
          title: trimmed.slice(0, 32),
          mode: 'guidance',
        });
        if (!createdRes?.ok) {
          setErrorMsg(createdRes?.error || 'Could not start chat.');
          setInput(trimmed);
          return;
        }
        targetConv = createdRes.data;
      } else if (
        targetConv.title === 'New Conversation' ||
        targetConv.title === 'Morning Check-in & Clarity'
      ) {
        await updateConversation(targetConv.id, { title: trimmed.slice(0, 32) });
      }

      const priorHistory = targetConv.messages || [];

      const userRes = await appendChatMessage(targetConv.id, {
        sender: 'user',
        text: trimmed,
        isMock: false,
      });
      if (!userRes?.ok) {
        setErrorMsg(userRes?.error || 'Could not send message.');
        setInput(trimmed);
        return;
      }

      setIsTyping(true);
      const response = await sendCompanionMessage({
        message: trimmed,
        mode: targetConv.mode || 'guidance',
        history: priorHistory,
        contextPreferences: companionContextPrefs,
        accessToken,
      });

      const aiRes = await appendChatMessage(targetConv.id, {
        sender: 'ai',
        text: response.text,
        isMock: false,
      });
      if (!aiRes?.ok) {
        setErrorMsg(aiRes?.error || 'Could not save companion reply.');
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to reply right now.');
    } finally {
      setIsTyping(false);
      sendingRef.current = false;
    }
  };

  return (
    <section className="panel ai-panel">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="!mb-0">
            <Sparkles size={18} /> AI Assistant
          </h3>
          {companionContextPrefs.enabled && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[9px] font-bold text-[#6B4894] dark:text-[#E3AADD] shrink-0">
              Context On
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => navigate('/companion')}
          className="text-[11px] font-bold text-[#76569A] dark:text-[#E3AADD] inline-flex items-center gap-0.5 hover:underline bg-transparent border-0"
        >
          Full Companion <ArrowUpRight size={13} />
        </button>
      </div>

      <div className="chat-area">
        {conversationsLoading && safeConversations.length === 0 ? (
          <div className="flex items-center gap-2 text-[11px] text-[#8E7E98] py-3">
            <Loader2 size={13} className="animate-spin" /> Loading chat...
          </div>
        ) : (
          activeConv.messages.slice(-6).map((msg) => (
            <div key={msg.id} className={`chat-bubble ${msg.sender}`}>
              {msg.text}
            </div>
          ))
        )}
        {isTyping && (
          <div className="chat-bubble ai opacity-75 italic">
            Thinking...
          </div>
        )}
        {errorMsg && (
          <div className="text-[10px] font-semibold text-[#9B3B3B] dark:text-[#F6BCBA] px-1">
            {errorMsg}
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
