import { useState } from 'react';
import { Info, History, X, Loader2, RefreshCw, AlertCircle } from 'lucide-react';
import { useAppData } from '../hooks/useAppContexts';
import { sendCompanionMessage } from '../services/aiService';
import ModeSelector from '../components/companion/ModeSelector';
import ChatHistory from '../components/companion/ChatHistory';
import ChatWindow from '../components/companion/ChatWindow';
import Button from '../components/common/Button';

function Companion() {
  const {
    conversations,
    conversationsLoading,
    conversationsError,
    refreshConversations,
    createConversation,
    updateConversation,
    deleteConversation,
    appendChatMessage,
  } = useAppData();

  const [selectedId, setSelectedId] = useState(null);
  const [draftMode, setDraftMode] = useState('guidance');
  const [isTyping, setIsTyping] = useState(false);
  const [localError, setLocalError] = useState('');
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);

  const activeConversation =
    conversations.find((c) => c.id === selectedId) || conversations[0] || null;
  const activeMode = activeConversation?.mode || draftMode;

  const handleNewConversation = async () => {
    setLocalError('');
    const res = await createConversation({
      title: 'New Conversation',
      mode: activeMode,
      initialAiText:
        "Ready when you are. Tell me what's on your mind, or tap a suggested prompt below.",
    });
    if (!res?.ok) {
      setLocalError(res?.error || 'Could not start a new conversation.');
      return;
    }
    setSelectedId(res.data.id);
    setMobileHistoryOpen(false);
  };

  const handleDeleteConversation = async (id) => {
    setLocalError('');
    const res = await deleteConversation(id);
    if (!res?.ok) {
      setLocalError(res?.error || 'Could not delete conversation.');
      return;
    }
    if (selectedId === id) {
      setSelectedId(null);
    }
  };

  const handleModeChange = async (modeId) => {
    setLocalError('');
    if (!activeConversation) {
      setDraftMode(modeId);
      return;
    }
    const res = await updateConversation(activeConversation.id, { mode: modeId });
    if (!res?.ok) {
      setLocalError(res?.error || 'Could not switch mode.');
    }
  };

  const handleSendMessage = async (text) => {
    if (isTyping) return;
    setLocalError('');

    let targetConv = activeConversation;
    const currentMode = targetConv?.mode || draftMode;

    if (!targetConv) {
      const createdRes = await createConversation({
        title: text.slice(0, 36),
        mode: currentMode,
      });
      if (!createdRes?.ok) {
        setLocalError(createdRes?.error || 'Could not start conversation.');
        return;
      }
      targetConv = createdRes.data;
      setSelectedId(targetConv.id);
    } else if (
      targetConv.title === 'New Conversation' ||
      targetConv.title === 'Morning Check-in & Clarity'
    ) {
      await updateConversation(targetConv.id, { title: text.slice(0, 36) });
    }

    const userMsgRes = await appendChatMessage(targetConv.id, {
      sender: 'user',
      text,
      isMock: false,
    });
    if (!userMsgRes?.ok) {
      setLocalError(userMsgRes?.error || 'Could not send message.');
      return;
    }

    const updatedHistory = [...(targetConv.messages || []), userMsgRes.data];

    setIsTyping(true);
    try {
      const response = await sendCompanionMessage({
        message: text,
        mode: currentMode,
        history: updatedHistory,
      });

      const aiMsgRes = await appendChatMessage(targetConv.id, {
        sender: 'ai',
        text: response.text,
        isMock: Boolean(response.isMock),
      });
      if (!aiMsgRes?.ok) {
        setLocalError(aiMsgRes?.error || 'Could not save companion reply.');
      }
    } catch {
      setLocalError('Unable to generate companion reply right now.');
    } finally {
      setIsTyping(false);
    }
  };

  const displayError = localError || conversationsError;

  return (
    <div className="space-y-4">
      {/* Prototype Mock AI Notice */}
      <div className="rounded-2xl px-4 py-2.5 bg-white/75 dark:bg-[#30273D]/90 border border-[#C8A8E9]/30 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#5E4B70] dark:text-[#E6D6F3]">
          <Info size={15} className="text-[#76569A] dark:text-[#E3AADD] shrink-0" />
          <span>
            <strong>Prototype Mock Companion:</strong> Responses are currently generated from local contextual templates (<code>aiService.js</code>) and saved to your Supabase account.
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

      {displayError && (
        <div
          role="alert"
          className="rounded-2xl px-4 py-3 bg-[#F6BCBA]/35 border border-[#F6BCBA] flex items-center justify-between gap-3 text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            {displayError}
          </span>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setLocalError('');
              refreshConversations();
            }}
          >
            <RefreshCw size={13} /> Retry
          </Button>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-4 min-h-[600px] lg:h-[calc(100vh-225px)]">
        {/* Desktop History */}
        <div className="hidden lg:block min-h-0">
          <ChatHistory
            conversations={conversations}
            activeId={activeConversation?.id}
            onSelect={(id) => setSelectedId(id)}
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
                    setSelectedId(id);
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
              activeModeId={activeMode}
              onSelectMode={handleModeChange}
            />
          </div>

          {conversationsLoading && conversations.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 text-xs text-[#8E7E98]">
              <Loader2 size={22} className="animate-spin text-[#76569A] dark:text-[#E3AADD]" />
              <span>Loading your conversations...</span>
            </div>
          ) : (
            <ChatWindow
              conversation={activeConversation || { mode: activeMode, messages: [] }}
              isTyping={isTyping}
              onSendMessage={handleSendMessage}
            />
          )}
        </section>
      </div>
    </div>
  );
}

export default Companion;
