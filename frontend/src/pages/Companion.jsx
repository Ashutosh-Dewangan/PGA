import { useState } from 'react';
import { Info, History, X } from 'lucide-react';
import { useAppData } from '../hooks/useAppContexts';
import { sendCompanionMessage } from '../services/aiService';
import ModeSelector from '../components/companion/ModeSelector';
import ChatHistory from '../components/companion/ChatHistory';
import ChatWindow from '../components/companion/ChatWindow';

function Companion() {
  const { conversations, setConversations } = useAppData();
  const [activeId, setActiveId] = useState(
    () => conversations[0]?.id || 'conv-default'
  );
  const [isTyping, setIsTyping] = useState(false);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);

  const activeConversation =
    conversations.find((c) => c.id === activeId) || conversations[0];

  const handleNewConversation = () => {
    const mode = activeConversation?.mode || 'guidance';
    const newConv = {
      id: `conv-${Date.now()}`,
      title: 'New Conversation',
      mode,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: 'ai',
          text: "Ready when you are. Tell me what's on your mind, or tap a suggested prompt below.",
          timestamp: new Date().toISOString(),
          isMock: true,
        },
      ],
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveId(newConv.id);
    setMobileHistoryOpen(false);
  };

  const handleDeleteConversation = (id) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (id === activeId && next.length > 0) {
        setActiveId(next[0].id);
      }
      return next;
    });
  };

  const handleModeChange = (modeId) => {
    if (!activeConversation) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConversation.id ? { ...c, mode: modeId } : c))
    );
  };

  const handleSendMessage = async (text) => {
    if (!activeConversation || isTyping) return;
    const convId = activeConversation.id;
    const currentMode = activeConversation.mode || 'guidance';

    const userMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    const isDefaultTitle =
      activeConversation.title === 'New Conversation' ||
      activeConversation.title === 'Morning Check-in & Clarity';

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              title: isDefaultTitle ? text.slice(0, 36) : c.title,
              updatedAt: new Date().toISOString(),
              messages: [...c.messages, userMessage],
            }
          : c
      )
    );

    setIsTyping(true);
    try {
      const response = await sendCompanionMessage({
        message: text,
        mode: currentMode,
        history: [...activeConversation.messages, userMessage],
      });

      const aiMessage = {
        id: `msg-${Date.now() + 1}`,
        sender: 'ai',
        text: response.text,
        timestamp: new Date().toISOString(),
        isMock: response.isMock,
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                updatedAt: new Date().toISOString(),
                messages: [...c.messages, aiMessage],
              }
            : c
        )
      );
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Prototype Mock AI Notice */}
      <div className="rounded-2xl px-4 py-2.5 bg-white/75 dark:bg-[#30273D]/90 border border-[#C8A8E9]/30 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#5E4B70] dark:text-[#E6D6F3]">
          <Info size={15} className="text-[#76569A] dark:text-[#E3AADD] shrink-0" />
          <span>
            <strong>Prototype Mock Companion:</strong> Responses are currently generated from local contextual templates (`aiService.js`), ready for future backend LLM integration.
          </span>
        </div>

        <button
          type="button"
          onClick={() => setMobileHistoryOpen((o) => !o)}
          className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F4E7F8] dark:bg-[#3A2F4B] font-bold text-[#483957] dark:text-[#F4E7F8]"
        >
          <History size={14} /> History ({conversations.length})
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-4 min-h-[600px] lg:h-[calc(100vh-225px)]">
        {/* Desktop History */}
        <div className="hidden lg:block min-h-0">
          <ChatHistory
            conversations={conversations}
            activeId={activeConversation?.id}
            onSelect={(id) => setActiveId(id)}
            onNewChat={handleNewConversation}
            onDelete={handleDeleteConversation}
          />
        </div>

        {/* Mobile History Drawer */}
        {mobileHistoryOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-[#201B2B]/40"
              onClick={() => setMobileHistoryOpen(false)}
            />
            <div className="relative z-10 w-80 max-w-[85vw] h-full p-3 bg-[#F4E7F8] dark:bg-[#201B2B]">
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={() => setMobileHistoryOpen(false)}
                  aria-label="Close chat history"
                  className="p-1.5 rounded-lg bg-white/80 dark:bg-[#30273D]"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="h-[calc(100%-44px)]">
                <ChatHistory
                  conversations={conversations}
                  activeId={activeConversation?.id}
                  onSelect={(id) => {
                    setActiveId(id);
                    setMobileHistoryOpen(false);
                  }}
                  onNewChat={handleNewConversation}
                  onDelete={handleDeleteConversation}
                />
              </div>
            </div>
          </div>
        )}

        {/* Chat Area */}
        <section className="rounded-2xl bg-white/80 dark:bg-[#30273D]/90 border border-white/80 dark:border-[#C8A8E9]/20 p-4 sm:p-5 shadow-[0_5px_18px_rgba(91,65,112,0.09)] flex flex-col min-h-[540px] lg:min-h-0 backdrop-blur-md">
          <div className="pb-3 mb-3 border-b border-[#C8A8E9]/20">
            <ModeSelector
              activeModeId={activeConversation?.mode || 'guidance'}
              onSelectMode={handleModeChange}
            />
          </div>

          <ChatWindow
            conversation={activeConversation}
            isTyping={isTyping}
            onSendMessage={handleSendMessage}
          />
        </section>
      </div>
    </div>
  );
}

export default Companion;
