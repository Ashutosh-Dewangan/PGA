import { useState, useRef, useMemo } from 'react';
import {
  Info,
  History,
  X,
  Loader2,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
  SlidersHorizontal,
  Music2,
  ArrowRight,
} from 'lucide-react';
import { useAppData, useAuth, useRouter } from '../hooks/useAppContexts';
import { sendCompanionMessage } from '../services/aiService';
import { detectCompanionMusicSuggestion } from '../utils/musicRecommendations';
import ModeSelector from '../components/companion/ModeSelector';
import ChatHistory from '../components/companion/ChatHistory';
import ChatWindow from '../components/companion/ChatWindow';
import Button from '../components/common/Button';

const CONTEXT_CATEGORY_OPTIONS = [
  { key: 'tasks', label: 'Tasks', modes: ['productivity', 'guidance'] },
  { key: 'goals', label: 'Goals', modes: ['productivity', 'guidance'] },
  { key: 'moods', label: 'Mood Logs (Opt-in)', modes: ['emotional'] },
  { key: 'reflections', label: 'Reflections (Opt-in)', modes: ['emotional'] },
  { key: 'journal', label: 'Private Journal (Opt-in)', modes: ['emotional'] },
];

const CATEGORY_LABELS = {
  tasks: 'Tasks',
  goals: 'Goals',
  moods: 'Moods',
  reflections: 'Reflections',
  journal: 'Journal',
};

function Companion() {
  const { accessToken } = useAuth();
  const { navigate } = useRouter();
  const {
    conversations,
    conversationsLoading,
    conversationsError,
    refreshConversations,
    createConversation,
    updateConversation,
    deleteConversation,
    appendChatMessage,
    companionContextPrefs,
    toggleCompanionContextEnabled,
    toggleCompanionContextCategory,
    selectPlaylist,
    openMusicPlayer,
  } = useAppData();

  const [selectedId, setSelectedId] = useState(null);
  const [draftMode, setDraftMode] = useState('guidance');
  const [isTyping, setIsTyping] = useState(false);
  const [localError, setLocalError] = useState('');
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [contextPanelOpen, setContextPanelOpen] = useState(false);
  const [lastContextUsed, setLastContextUsed] = useState([]);
  const [dismissedMusicKey, setDismissedMusicKey] = useState('');
  const sendingRef = useRef(false);

  const activeConversation =
    conversations.find((c) => c.id === selectedId) || conversations[0] || null;
  const activeMode = activeConversation?.mode || draftMode;

  const musicSuggestion = useMemo(
    () => detectCompanionMusicSuggestion(activeConversation?.messages, activeMode),
    [activeConversation?.messages, activeMode]
  );

  const currentMusicSuggestionKey = musicSuggestion
    ? `${activeConversation?.id || 'draft'}:${activeConversation?.messages?.length || 0}:${musicSuggestion.category}`
    : '';
  const showMusicSuggestion = Boolean(
    musicSuggestion && currentMusicSuggestionKey !== dismissedMusicKey
  );

  const activeEligibleCategories = companionContextPrefs.enabled
    ? CONTEXT_CATEGORY_OPTIONS.filter(
        (opt) =>
          companionContextPrefs.categories?.[opt.key] &&
          opt.modes.includes(activeMode)
      ).map((opt) => CATEGORY_LABELS[opt.key])
    : [];

  const handleNewConversation = async () => {
    if (sendingRef.current) return;
    setLocalError('');
    setLastContextUsed([]);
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
    if (sendingRef.current) return;
    setLocalError('');
    const res = await deleteConversation(id);
    if (!res?.ok) {
      setLocalError(res?.error || 'Could not delete conversation.');
      return;
    }
    if (selectedId === id) {
      setSelectedId(null);
      setLastContextUsed([]);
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
    if (isTyping || sendingRef.current) return;
    sendingRef.current = true;
    setLocalError('');

    let targetConv = activeConversation;
    const currentMode = targetConv?.mode || draftMode;

    try {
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

      const priorHistory = targetConv.messages || [];

      const userMsgRes = await appendChatMessage(targetConv.id, {
        sender: 'user',
        text,
        isMock: false,
      });
      if (!userMsgRes?.ok) {
        setLocalError(userMsgRes?.error || 'Could not send message.');
        return;
      }

      setIsTyping(true);
      const response = await sendCompanionMessage({
        message: text,
        mode: currentMode,
        history: priorHistory,
        contextPreferences: companionContextPrefs,
        accessToken,
      });

      setLastContextUsed(
        Array.isArray(response.contextUsed) ? response.contextUsed : []
      );

      const aiMsgRes = await appendChatMessage(targetConv.id, {
        sender: 'ai',
        text: response.text,
        isMock: false,
      });
      if (!aiMsgRes?.ok) {
        setLocalError(aiMsgRes?.error || 'Could not save companion reply.');
      }
    } catch (err) {
      setLocalError(
        err?.message || 'Unable to generate companion reply right now.'
      );
    } finally {
      setIsTyping(false);
      sendingRef.current = false;
    }
  };

  const displayError = localError || conversationsError;

  return (
    <div className="space-y-4">
      {/* AI Companion Notice & Personal Context Controls */}
      <div className="rounded-2xl px-4 py-2.5 bg-white/75 dark:bg-[#30273D]/90 border border-[#C8A8E9]/30 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#5E4B70] dark:text-[#E6D6F3]">
            <Info size={15} className="text-[#76569A] dark:text-[#E3AADD] shrink-0" />
            <span>
              <strong>PGA AI Companion:</strong> Guided personal support powered by Gemini and saved privately to your Supabase account.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/planner')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F4E7F8]/90 dark:bg-[#201B2B] border border-[#C8A8E9]/30 font-bold text-[#5E4B70] dark:text-[#E6D6F3] hover:brightness-95 transition"
            >
              <span>Open Daily Planner</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/journeys')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F2DDDC]/75 dark:bg-[#3A2F4B] border border-[#C8A8E9]/30 font-bold text-[#5E4B70] dark:text-[#E6D6F3] hover:brightness-95 transition"
            >
              <span>Guided Journeys</span>
            </button>

            <button
              type="button"
              onClick={() => setContextPanelOpen((o) => !o)}
              aria-expanded={contextPanelOpen}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold border transition ${
                companionContextPrefs.enabled
                  ? 'bg-gradient-to-r from-[#C8A8E9]/60 to-[#E3AADD]/60 border-[#C8A8E9] text-[#3A274B] dark:text-[#F4E7F8]'
                  : 'bg-[#F4E7F8]/80 dark:bg-[#201B2B] border-[#C8A8E9]/25 text-[#5E4B70] dark:text-[#C3B3CD]'
              }`}
            >
              <SlidersHorizontal size={13} />
              <span>
                Personal Context:{' '}
                {companionContextPrefs.enabled
                  ? activeEligibleCategories.length > 0
                    ? activeEligibleCategories.join(', ')
                    : 'On (none for mode)'
                  : 'Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileHistoryOpen((o) => !o)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F4E7F8] dark:bg-[#3A2F4B] font-bold text-[#483957] dark:text-[#F4E7F8]"
            >
              <History size={14} /> History ({conversations.length})
            </button>
          </div>
        </div>

        {contextPanelOpen && (
          <div className="pt-2.5 border-t border-[#C8A8E9]/25 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-[#483957] dark:text-[#F4E7F8]">
                <input
                  type="checkbox"
                  checked={companionContextPrefs.enabled}
                  onChange={toggleCompanionContextEnabled}
                  className="accent-[#C8A8E9] w-4 h-4 rounded"
                />
                <span>Allow Companion to reference selected PGA personal data</span>
              </label>

              <span className="inline-flex items-center gap-1 text-[11px] text-[#7D6C8C] dark:text-[#C3B3CD]">
                <ShieldCheck size={13} className="text-[#76569A] dark:text-[#E3AADD]" />
                Disabled by default · RLS-scoped · Mode-selective
              </span>
            </div>

            {companionContextPrefs.enabled && (
              <div className="flex flex-wrap gap-2">
                {CONTEXT_CATEGORY_OPTIONS.map((opt) => {
                  const checked = Boolean(companionContextPrefs.categories?.[opt.key]);
                  const appliesToMode = opt.modes.includes(activeMode);
                  return (
                    <label
                      key={opt.key}
                      title={
                        appliesToMode
                          ? `Used in ${activeMode} mode when enabled`
                          : 'Used in Emotional Support / Personal Guidance / Productivity modes selectively'
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer transition ${
                        checked
                          ? 'bg-[#F4E7F8] dark:bg-[#3A2F4B] border-[#C8A8E9] text-[#483957] dark:text-[#F4E7F8]'
                          : 'bg-white/60 dark:bg-[#201B2B]/60 border-[#C8A8E9]/25 text-[#6E5C7E] dark:text-[#C3B3CD]'
                      } ${!appliesToMode ? 'opacity-65' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCompanionContextCategory(opt.key)}
                        className="accent-[#C8A8E9] w-3.5 h-3.5 rounded"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {lastContextUsed.length > 0 && (
          <div className="flex items-center gap-1.5 text-[11px] text-[#6B4894] dark:text-[#E3AADD] font-semibold">
            <ShieldCheck size={13} />
            <span>
              Last response used PGA context:{' '}
              {lastContextUsed.map((k) => CATEGORY_LABELS[k] || k).join(', ')}
            </span>
          </div>
        )}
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
            onSelect={(id) => {
              setSelectedId(id);
              setLocalError('');
              setLastContextUsed([]);
            }}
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
                    setLocalError('');
                    setLastContextUsed([]);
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
            <>
              <ChatWindow
                conversation={activeConversation || { mode: activeMode, messages: [] }}
                isTyping={isTyping}
                onSendMessage={handleSendMessage}
              />

              {showMusicSuggestion && (
                <div
                  role="status"
                  className="mt-2.5 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-[#F4E7F8] via-[#F2DDDC]/80 to-[#C3C7F4]/60 dark:from-[#3A2F4B] dark:to-[#2D3049] border border-[#C8A8E9]/35 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 text-[#483957] dark:text-[#F4E7F8] font-semibold">
                    <Music2
                      size={15}
                      className="text-[#76569A] dark:text-[#E3AADD] shrink-0"
                    />
                    <span>{musicSuggestion.promptText}</span>
                  </div>

                  <div className="flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={() => {
                        openMusicPlayer(musicSuggestion.playlistId, {
                          expand: true,
                          tab: 'player',
                        });
                      }}
                      className="px-2.5 py-1 rounded-xl bg-white/90 dark:bg-[#201B2B] text-[#483957] dark:text-[#F4E7F8] font-extrabold text-[11px] border border-[#C8A8E9]/30 hover:brightness-95 transition"
                    >
                      Listen ({musicSuggestion.category})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        selectPlaylist(musicSuggestion.playlistId);
                        navigate('/break', { focusMusic: true });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B] font-extrabold text-[11px] border-0 hover:brightness-95 transition"
                    >
                      Take a Break <ArrowRight size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDismissedMusicKey(currentMusicSuggestionKey)}
                      aria-label="Dismiss music suggestion"
                      className="p-1 rounded-lg text-[#6E5C7E] dark:text-[#C3B3CD] hover:bg-white/60 dark:hover:bg-[#201B2B]/60 bg-transparent border-0"
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default Companion;
