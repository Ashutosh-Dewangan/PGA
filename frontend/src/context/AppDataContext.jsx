import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { AppDataContext } from './contexts';
import { useAuth } from '../hooks/useAppContexts';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
  STORAGE_KEYS,
  readStorage,
  writeStorage,
  clearAllPGAData,
} from '../utils/storage';
import { INITIAL_NOTIFICATIONS } from '../data/seedData';
import {
  DEFAULT_PLAYLIST_ID,
  MUSIC_CATEGORIES,
  getPlaylistById,
  getAdjacentPlaylist,
} from '../data/playlists';
import { getTodayISO } from '../utils/dateUtils';
import {
  fetchUserTasks,
  createTaskForUser,
  updateTaskForUser,
  deleteTaskForUser,
  fetchUserGoals,
  createGoalForUser,
  updateGoalForUser,
  deleteGoalForUser,
  formatSupabaseError,
} from '../services/tasksGoalsService';
import {
  fetchUserJournal,
  createJournalForUser,
  updateJournalForUser,
  deleteJournalForUser,
  fetchUserNotes,
  createNoteForUser,
  updateNoteForUser,
  deleteNoteForUser,
  fetchUserMoods,
  createMoodForUser,
  deleteMoodForUser,
  fetchUserReflections,
  upsertReflectionForUser,
  fetchUserConversations,
  createConversationForUser,
  updateConversationForUser,
  deleteConversationForUser,
  appendChatMessageForUser,
  fetchUserLearning,
  upsertLearningProgressForUser,
} from '../services/pgaDataService';
import {
  loadAllDailyPlansForUser,
  saveDailyPlanForUser,
  requestAiDailyPlan,
} from '../services/plannerService';
import {
  loadWeeklyInsightsForUser,
  saveWeeklyInsightForUser,
  requestWeeklyInsightsApi,
} from '../services/insightsService';
import {
  loadUserJourneysForUser,
  createUserJourneyEnrolment,
  updateUserJourneyEnrolment,
} from '../services/journeysService';

const DEFAULT_SETTINGS = {
  language: 'English (India)',
  notifications: {
    dailyCheckin: true,
    goalDeadlines: true,
    breakReminders: true,
    weeklySummary: false,
  },
  preferredFocusMinutes: 25,
};

const EMPTY_LEARNING = {
  bookmarks: [],
  completed: [],
};

const DEFAULT_ACTIVITY = {
  focusSessions: 4,
  breathingSessions: 3,
  groundingSessions: 2,
};

const DEFAULT_COMPANION_CONTEXT_PREFS = {
  enabled: false,
  categories: {
    tasks: false,
    goals: false,
    moods: false,
    reflections: false,
    journal: false,
  },
};

function normalizeCompanionContextPrefs(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return DEFAULT_COMPANION_CONTEXT_PREFS;
  }
  const cats =
    raw.categories && typeof raw.categories === 'object' ? raw.categories : {};
  return {
    enabled: raw.enabled === true,
    categories: {
      tasks: cats.tasks === true,
      goals: cats.goals === true,
      moods: cats.moods === true,
      reflections: cats.reflections === true,
      journal: cats.journal === true,
    },
  };
}

const VALID_MUSIC_CATEGORIES = new Set(['All', ...MUSIC_CATEGORIES]);

const DEFAULT_MUSIC_PREFS = {
  selectedPlaylistId: DEFAULT_PLAYLIST_ID,
  selectedCategory: MUSIC_CATEGORIES[0],
  mood: 'calm',
  activity: 'studying',
  intention: '',
  playerOpen: false,
};

function normalizeMusicPrefs(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return DEFAULT_MUSIC_PREFS;
  }
  const resolvedPlaylist = getPlaylistById(raw.selectedPlaylistId);
  const selectedCategory = VALID_MUSIC_CATEGORIES.has(raw.selectedCategory)
    ? raw.selectedCategory
    : resolvedPlaylist.category;

  return {
    selectedPlaylistId: resolvedPlaylist.id,
    selectedCategory,
    mood: typeof raw.mood === 'string' && raw.mood ? raw.mood : 'calm',
    activity:
      typeof raw.activity === 'string' && raw.activity ? raw.activity : 'studying',
    intention: typeof raw.intention === 'string' ? raw.intention : '',
    playerOpen: raw.playerOpen === true,
  };
}

export function AppDataProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id || null;
  const userIdRef = useRef(userId);
  userIdRef.current = userId;

  // Supabase-backed Tasks & Goals (preserved from prior phase)
  const [tasksState, setTasksState] = useState({
    ownerId: null,
    items: [],
    error: '',
    refreshing: false,
  });

  const [goalsState, setGoalsState] = useState({
    ownerId: null,
    items: [],
    error: '',
    refreshing: false,
  });

  // Supabase-backed Phase 7 remaining modules
  const [journalState, setJournalState] = useState({
    ownerId: null,
    items: [],
    error: '',
    refreshing: false,
  });

  const [notesState, setNotesState] = useState({
    ownerId: null,
    items: [],
    error: '',
    refreshing: false,
  });

  const [moodsState, setMoodsState] = useState({
    ownerId: null,
    items: [],
    error: '',
    refreshing: false,
  });

  const [reflectionsState, setReflectionsState] = useState({
    ownerId: null,
    items: [],
    error: '',
    refreshing: false,
  });

  const [conversationsState, setConversationsState] = useState({
    ownerId: null,
    items: [],
    error: '',
    refreshing: false,
  });

  const [learningCloudState, setLearningCloudState] = useState({
    ownerId: null,
    data: EMPTY_LEARNING,
    error: '',
    refreshing: false,
  });

  // Non-database local modules (unchanged as requested)
  const [notifications, setNotifications] = useLocalStorage(
    STORAGE_KEYS.NOTIFICATIONS,
    INITIAL_NOTIFICATIONS
  );
  const [activityLog, setActivityLog] = useLocalStorage(
    STORAGE_KEYS.ACTIVITY,
    DEFAULT_ACTIVITY
  );
  const [settings, setSettings] = useLocalStorage(
    STORAGE_KEYS.SETTINGS,
    DEFAULT_SETTINGS
  );

  // User-isolated AI personal context preferences (STRICTLY DISABLED BY DEFAULT)
  const [contextPrefsByOwner, setContextPrefsByOwner] = useState({});

  // User-isolated Music & playlist preferences (synced across Dashboard & Take a Break)
  const [musicPrefsByOwner, setMusicPrefsByOwner] = useState({});
  const [musicExpandedByOwner, setMusicExpandedByOwner] = useState({});
  const [musicExpandedViewByOwner, setMusicExpandedViewByOwner] = useState({});

  // Phase 12, 13, 14 user-isolated states
  const [dailyPlansState, setDailyPlansState] = useState({
    ownerId: null,
    plansByDate: {},
    storageMode: 'supabase',
    error: '',
    refreshing: false,
  });

  const [weeklyInsightsState, setWeeklyInsightsState] = useState({
    ownerId: null,
    reports: [],
    storageMode: 'supabase',
    error: '',
    refreshing: false,
  });

  const [insightsPrivacyByOwner, setInsightsPrivacyByOwner] = useState({});

  const [userJourneysState, setUserJourneysState] = useState({
    ownerId: null,
    items: [],
    storageMode: 'supabase',
    error: '',
    refreshing: false,
  });

  // Load all Supabase-backed user data whenever authenticated user changes
  useEffect(() => {
    if (!userId) return undefined;
    let active = true;

    const runLoader = async (fetcher, setter, errorFallback) => {
      try {
        const result = await fetcher(userId);
        if (!active || userIdRef.current !== userId) return;
        setter({ ownerId: userId, items: result, error: '', refreshing: false });
      } catch (err) {
        if (!active || userIdRef.current !== userId) return;
        setter((prev) => ({
          ownerId: userId,
          items: prev.ownerId === userId ? prev.items : [],
          error: formatSupabaseError(err, errorFallback),
          refreshing: false,
        }));
      }
    };

    const loadLearning = async () => {
      try {
        const result = await fetchUserLearning(userId);
        if (!active || userIdRef.current !== userId) return;
        setLearningCloudState({
          ownerId: userId,
          data: result,
          error: '',
          refreshing: false,
        });
      } catch (err) {
        if (!active || userIdRef.current !== userId) return;
        setLearningCloudState((prev) => ({
          ownerId: userId,
          data: prev.ownerId === userId ? prev.data : EMPTY_LEARNING,
          error: formatSupabaseError(err, 'Could not load learning progress.'),
          refreshing: false,
        }));
      }
    };

    runLoader(fetchUserTasks, setTasksState, 'Could not load your tasks.');
    runLoader(fetchUserGoals, setGoalsState, 'Could not load your goals.');
    runLoader(fetchUserJournal, setJournalState, 'Could not load journal entries.');
    runLoader(fetchUserNotes, setNotesState, 'Could not load notes.');
    runLoader(fetchUserMoods, setMoodsState, 'Could not load mood check-ins.');
    runLoader(fetchUserReflections, setReflectionsState, 'Could not load reflections.');
    runLoader(fetchUserConversations, setConversationsState, 'Could not load AI conversations.');
    loadLearning();

    const loadPhase12to14 = async () => {
      try {
        const res = await loadAllDailyPlansForUser(userId);
        if (!active || userIdRef.current !== userId) return;
        setDailyPlansState({
          ownerId: userId,
          plansByDate: res.plansByDate,
          storageMode: res.storageMode,
          error: '',
          refreshing: false,
        });
      } catch (err) {
        if (!active || userIdRef.current !== userId) return;
        setDailyPlansState((prev) => ({
          ownerId: userId,
          plansByDate: prev.ownerId === userId ? prev.plansByDate : {},
          storageMode: 'local',
          error: formatSupabaseError(err, 'Could not load daily plans.'),
          refreshing: false,
        }));
      }

      try {
        const res = await loadWeeklyInsightsForUser(userId);
        if (!active || userIdRef.current !== userId) return;
        setWeeklyInsightsState({
          ownerId: userId,
          reports: res.reports,
          storageMode: res.storageMode,
          error: '',
          refreshing: false,
        });
      } catch (err) {
        if (!active || userIdRef.current !== userId) return;
        setWeeklyInsightsState((prev) => ({
          ownerId: userId,
          reports: prev.ownerId === userId ? prev.reports : [],
          storageMode: 'local',
          error: formatSupabaseError(err, 'Could not load weekly insights.'),
          refreshing: false,
        }));
      }

      try {
        const res = await loadUserJourneysForUser(userId);
        if (!active || userIdRef.current !== userId) return;
        setUserJourneysState({
          ownerId: userId,
          items: res.journeys,
          storageMode: res.storageMode,
          error: '',
          refreshing: false,
        });
      } catch (err) {
        if (!active || userIdRef.current !== userId) return;
        setUserJourneysState((prev) => ({
          ownerId: userId,
          items: prev.ownerId === userId ? prev.items : [],
          storageMode: 'local',
          error: formatSupabaseError(err, 'Could not load guided journeys.'),
          refreshing: false,
        }));
      }
    };

    loadPhase12to14();

    return () => {
      active = false;
    };
  }, [userId]);

  // -------------------------------------------------------------------------
  // Derived user-isolated views (instant clear on logout / account switch)
  // -------------------------------------------------------------------------
  const tasks = useMemo(
    () => (userId && tasksState.ownerId === userId ? tasksState.items : []),
    [userId, tasksState]
  );
  const tasksLoading = Boolean(
    userId && (tasksState.ownerId !== userId || tasksState.refreshing)
  );
  const tasksError = userId && tasksState.ownerId === userId ? tasksState.error : '';

  const goals = useMemo(
    () => (userId && goalsState.ownerId === userId ? goalsState.items : []),
    [userId, goalsState]
  );
  const goalsLoading = Boolean(
    userId && (goalsState.ownerId !== userId || goalsState.refreshing)
  );
  const goalsError = userId && goalsState.ownerId === userId ? goalsState.error : '';

  const journalEntries = useMemo(
    () => (userId && journalState.ownerId === userId ? journalState.items : []),
    [userId, journalState]
  );
  const journalLoading = Boolean(
    userId && (journalState.ownerId !== userId || journalState.refreshing)
  );
  const journalError = userId && journalState.ownerId === userId ? journalState.error : '';

  const notes = useMemo(
    () => (userId && notesState.ownerId === userId ? notesState.items : []),
    [userId, notesState]
  );
  const notesLoading = Boolean(
    userId && (notesState.ownerId !== userId || notesState.refreshing)
  );
  const notesError = userId && notesState.ownerId === userId ? notesState.error : '';

  const moodEntries = useMemo(
    () => (userId && moodsState.ownerId === userId ? moodsState.items : []),
    [userId, moodsState]
  );
  const moodsLoading = Boolean(
    userId && (moodsState.ownerId !== userId || moodsState.refreshing)
  );
  const moodsError = userId && moodsState.ownerId === userId ? moodsState.error : '';

  const reflections = useMemo(
    () => (userId && reflectionsState.ownerId === userId ? reflectionsState.items : []),
    [userId, reflectionsState]
  );
  const reflectionsLoading = Boolean(
    userId && (reflectionsState.ownerId !== userId || reflectionsState.refreshing)
  );
  const reflectionsError =
    userId && reflectionsState.ownerId === userId ? reflectionsState.error : '';

  const conversations = useMemo(
    () => (userId && conversationsState.ownerId === userId ? conversationsState.items : []),
    [userId, conversationsState]
  );
  const conversationsLoading = Boolean(
    userId && (conversationsState.ownerId !== userId || conversationsState.refreshing)
  );
  const conversationsError =
    userId && conversationsState.ownerId === userId ? conversationsState.error : '';

  const learningState = useMemo(
    () =>
      userId && learningCloudState.ownerId === userId
        ? learningCloudState.data
        : EMPTY_LEARNING,
    [userId, learningCloudState]
  );
  const learningLoading = Boolean(
    userId && (learningCloudState.ownerId !== userId || learningCloudState.refreshing)
  );
  const learningError =
    userId && learningCloudState.ownerId === userId ? learningCloudState.error : '';

  const dailyPlansByDate = useMemo(
    () => (userId && dailyPlansState.ownerId === userId ? dailyPlansState.plansByDate : {}),
    [userId, dailyPlansState]
  );
  const dailyPlannerLoading = Boolean(
    userId && (dailyPlansState.ownerId !== userId || dailyPlansState.refreshing)
  );
  const dailyPlannerError =
    userId && dailyPlansState.ownerId === userId ? dailyPlansState.error : '';
  const dailyPlannerStorageMode =
    userId && dailyPlansState.ownerId === userId ? dailyPlansState.storageMode : 'supabase';

  const weeklyInsightsReports = useMemo(
    () => (userId && weeklyInsightsState.ownerId === userId ? weeklyInsightsState.reports : []),
    [userId, weeklyInsightsState]
  );
  const weeklyInsightsLoading = Boolean(
    userId && (weeklyInsightsState.ownerId !== userId || weeklyInsightsState.refreshing)
  );
  const weeklyInsightsError =
    userId && weeklyInsightsState.ownerId === userId ? weeklyInsightsState.error : '';
  const weeklyInsightsStorageMode =
    userId && weeklyInsightsState.ownerId === userId
      ? weeklyInsightsState.storageMode
      : 'supabase';

  const insightsPrivacyPrefs = useMemo(() => {
    if (!userId) return { includeMood: false, includeJournal: false };
    if (insightsPrivacyByOwner[userId]) return insightsPrivacyByOwner[userId];
    const stored = readStorage(`pga_insights_privacy_${userId}`, null);
    return {
      includeMood: stored?.includeMood === true,
      includeJournal: stored?.includeJournal === true,
    };
  }, [userId, insightsPrivacyByOwner]);

  const setInsightsPrivacyPrefs = useCallback(
    (updater) => {
      if (!userId) return;
      setInsightsPrivacyByOwner((prev) => {
        const current =
          prev[userId] ||
          readStorage(`pga_insights_privacy_${userId}`, {
            includeMood: false,
            includeJournal: false,
          });
        const nextRaw = typeof updater === 'function' ? updater(current) : updater;
        const next = {
          includeMood: nextRaw?.includeMood === true,
          includeJournal: nextRaw?.includeJournal === true,
        };
        writeStorage(`pga_insights_privacy_${userId}`, next);
        return { ...prev, [userId]: next };
      });
    },
    [userId]
  );

  const userJourneys = useMemo(
    () => (userId && userJourneysState.ownerId === userId ? userJourneysState.items : []),
    [userId, userJourneysState]
  );
  const userJourneysLoading = Boolean(
    userId && (userJourneysState.ownerId !== userId || userJourneysState.refreshing)
  );
  const userJourneysError =
    userId && userJourneysState.ownerId === userId ? userJourneysState.error : '';
  const userJourneysStorageMode =
    userId && userJourneysState.ownerId === userId ? userJourneysState.storageMode : 'supabase';

  const companionContextPrefs = useMemo(() => {
    if (!userId) return DEFAULT_COMPANION_CONTEXT_PREFS;
    if (contextPrefsByOwner[userId]) return contextPrefsByOwner[userId];
    const stored = readStorage(`pga_companion_context_${userId}`, null);
    return normalizeCompanionContextPrefs(stored);
  }, [userId, contextPrefsByOwner]);

  const toggleCompanionContextEnabled = useCallback(() => {
    if (!userId) return;
    setContextPrefsByOwner((prev) => {
      const current =
        prev[userId] ||
        normalizeCompanionContextPrefs(
          readStorage(`pga_companion_context_${userId}`, null)
        );
      const next = {
        ...current,
        enabled: !current.enabled,
      };
      writeStorage(`pga_companion_context_${userId}`, next);
      return { ...prev, [userId]: next };
    });
  }, [userId]);

  const toggleCompanionContextCategory = useCallback(
    (categoryKey) => {
      if (!userId) return;
      if (!(categoryKey in DEFAULT_COMPANION_CONTEXT_PREFS.categories)) return;
      setContextPrefsByOwner((prev) => {
        const current =
          prev[userId] ||
          normalizeCompanionContextPrefs(
            readStorage(`pga_companion_context_${userId}`, null)
          );
        const next = {
          ...current,
          categories: {
            ...current.categories,
            [categoryKey]: !current.categories[categoryKey],
          },
        };
        writeStorage(`pga_companion_context_${userId}`, next);
        return { ...prev, [userId]: next };
      });
    },
    [userId]
  );

  const musicPrefs = useMemo(() => {
    if (!userId) return DEFAULT_MUSIC_PREFS;
    if (musicPrefsByOwner[userId]) return musicPrefsByOwner[userId];
    const stored = readStorage(`pga_music_prefs_${userId}`, null);
    return normalizeMusicPrefs(stored);
  }, [userId, musicPrefsByOwner]);

  const selectedPlaylist = useMemo(
    () => getPlaylistById(musicPrefs.selectedPlaylistId),
    [musicPrefs.selectedPlaylistId]
  );

  const updateMusicPrefsState = useCallback(
    (updater) => {
      if (!userId) return;
      setMusicPrefsByOwner((prev) => {
        const current =
          prev[userId] ||
          normalizeMusicPrefs(readStorage(`pga_music_prefs_${userId}`, null));
        const next = normalizeMusicPrefs(
          typeof updater === 'function' ? updater(current) : { ...current, ...updater }
        );
        writeStorage(`pga_music_prefs_${userId}`, next);
        return { ...prev, [userId]: next };
      });
    },
    [userId]
  );

  const selectPlaylist = useCallback(
    (playlistId, { openPlayer = true } = {}) => {
      const playlist = getPlaylistById(playlistId);
      updateMusicPrefsState((current) => ({
        ...current,
        selectedPlaylistId: playlist.id,
        selectedCategory: playlist.category,
        playerOpen: openPlayer ? true : current.playerOpen,
      }));
    },
    [updateMusicPrefsState]
  );

  const isMusicPlayerOpen = Boolean(userId && musicPrefs.playerOpen);
  const isMusicPlayerExpanded = Boolean(userId && musicExpandedByOwner[userId]);
  const musicExpandedTab =
    (userId && musicExpandedViewByOwner[userId]) || 'player';

  const setMusicPlayerExpanded = useCallback(
    (expanded, tab) => {
      if (!userId) return;
      setMusicExpandedByOwner((prev) => ({ ...prev, [userId]: Boolean(expanded) }));
      if (tab) {
        setMusicExpandedViewByOwner((prev) => ({ ...prev, [userId]: tab }));
      }
    },
    [userId]
  );

  const openMusicPlayer = useCallback(
    (playlistId = null, { expand = false, tab = 'player' } = {}) => {
      if (!userId) return;
      const target = getPlaylistById(playlistId || musicPrefs.selectedPlaylistId);
      updateMusicPrefsState((current) => ({
        ...current,
        selectedPlaylistId: target.id,
        selectedCategory: target.category,
        playerOpen: true,
      }));
      setMusicExpandedByOwner((prev) => ({ ...prev, [userId]: Boolean(expand) }));
      setMusicExpandedViewByOwner((prev) => ({ ...prev, [userId]: tab }));
    },
    [userId, musicPrefs.selectedPlaylistId, updateMusicPrefsState]
  );

  const closeMusicPlayer = useCallback(() => {
    if (!userId) return;
    setMusicExpandedByOwner((prev) => ({ ...prev, [userId]: false }));
    updateMusicPrefsState((current) => ({
      ...current,
      playerOpen: false,
    }));
  }, [userId, updateMusicPrefsState]);

  const playNextPlaylist = useCallback(() => {
    const next = getAdjacentPlaylist(musicPrefs.selectedPlaylistId, 1);
    if (next) selectPlaylist(next.id, { openPlayer: true });
  }, [musicPrefs.selectedPlaylistId, selectPlaylist]);

  const playPreviousPlaylist = useCallback(() => {
    const prevItem = getAdjacentPlaylist(musicPrefs.selectedPlaylistId, -1);
    if (prevItem) selectPlaylist(prevItem.id, { openPlayer: true });
  }, [musicPrefs.selectedPlaylistId, selectPlaylist]);

  const selectMusicCategory = useCallback(
    (category) => {
      if (!VALID_MUSIC_CATEGORIES.has(category)) return;
      updateMusicPrefsState((current) => ({
        ...current,
        selectedCategory: category,
      }));
    },
    [updateMusicPrefsState]
  );

  const updateMusicRecommendationInputs = useCallback(
    (inputs) => {
      updateMusicPrefsState((current) => ({
        ...current,
        ...inputs,
      }));
    },
    [updateMusicPrefsState]
  );

  // -------------------------------------------------------------------------
  // Generic refresh helper for array modules
  // -------------------------------------------------------------------------
  const makeRefresh = useCallback(
    (fetcher, setter, fallbackError) => async () => {
      if (!userId) return;
      setter((prev) => ({
        ...prev,
        ownerId: userId,
        error: '',
        refreshing: true,
      }));
      try {
        const items = await fetcher(userId);
        if (userIdRef.current !== userId) return;
        setter({ ownerId: userId, items, error: '', refreshing: false });
      } catch (err) {
        if (userIdRef.current !== userId) return;
        setter((prev) => ({
          ...prev,
          ownerId: userId,
          error: formatSupabaseError(err, fallbackError),
          refreshing: false,
        }));
      }
    },
    [userId]
  );

  const refreshTasks = useMemo(
    () => makeRefresh(fetchUserTasks, setTasksState, 'Could not refresh tasks.'),
    [makeRefresh]
  );
  const refreshGoals = useMemo(
    () => makeRefresh(fetchUserGoals, setGoalsState, 'Could not refresh goals.'),
    [makeRefresh]
  );
  const refreshJournal = useMemo(
    () => makeRefresh(fetchUserJournal, setJournalState, 'Could not refresh journal.'),
    [makeRefresh]
  );
  const refreshNotes = useMemo(
    () => makeRefresh(fetchUserNotes, setNotesState, 'Could not refresh notes.'),
    [makeRefresh]
  );
  const refreshMoods = useMemo(
    () => makeRefresh(fetchUserMoods, setMoodsState, 'Could not refresh mood check-ins.'),
    [makeRefresh]
  );
  const refreshReflections = useMemo(
    () => makeRefresh(fetchUserReflections, setReflectionsState, 'Could not refresh reflections.'),
    [makeRefresh]
  );
  const refreshConversations = useMemo(
    () =>
      makeRefresh(
        fetchUserConversations,
        setConversationsState,
        'Could not refresh AI conversations.'
      ),
    [makeRefresh]
  );

  const refreshLearning = useCallback(async () => {
    if (!userId) return;
    setLearningCloudState((prev) => ({
      ...prev,
      ownerId: userId,
      error: '',
      refreshing: true,
    }));
    try {
      const data = await fetchUserLearning(userId);
      if (userIdRef.current !== userId) return;
      setLearningCloudState({ ownerId: userId, data, error: '', refreshing: false });
    } catch (err) {
      if (userIdRef.current !== userId) return;
      setLearningCloudState((prev) => ({
        ...prev,
        ownerId: userId,
        error: formatSupabaseError(err, 'Could not refresh learning progress.'),
        refreshing: false,
      }));
    }
  }, [userId]);

  // -------------------------------------------------------------------------
  // Tasks CRUD (Supabase — preserved)
  // -------------------------------------------------------------------------
  const addTask = useCallback(
    async (text) => {
      const trimmed = (text || '').trim();
      if (!trimmed) return { ok: false, error: 'Task title cannot be empty.' };
      try {
        const created = await createTaskForUser(userId, trimmed);
        if (userIdRef.current !== userId) return { ok: false };
        setTasksState((prev) => ({
          ...prev,
          ownerId: userId,
          error: '',
          items: [...(prev.ownerId === userId ? prev.items : []), created],
        }));
        return { ok: true, data: created };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not add task.');
        setTasksState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  const updateTask = useCallback(
    async (id, updates) => {
      try {
        const updated = await updateTaskForUser(userId, id, updates);
        if (userIdRef.current !== userId) return { ok: false };
        setTasksState((prev) => ({
          ...prev,
          error: '',
          items: prev.items.map((t) => (t.id === id ? updated : t)),
        }));
        return { ok: true, data: updated };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not update task.');
        setTasksState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  const toggleTask = useCallback(
    async (id) => {
      const target = tasks.find((t) => t.id === id);
      if (!target) return { ok: false, error: 'Task not found.' };
      return updateTask(id, { done: !target.done });
    },
    [tasks, updateTask]
  );

  const deleteTask = useCallback(
    async (id) => {
      try {
        await deleteTaskForUser(userId, id);
        if (userIdRef.current !== userId) return { ok: false };
        setTasksState((prev) => ({
          ...prev,
          error: '',
          items: prev.items.filter((t) => t.id !== id),
        }));
        return { ok: true };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not delete task.');
        setTasksState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  // -------------------------------------------------------------------------
  // Goals CRUD (Supabase — preserved)
  // -------------------------------------------------------------------------
  const addGoal = useCallback(
    async (goalInput) => {
      try {
        const created = await createGoalForUser(userId, goalInput);
        if (userIdRef.current !== userId) return { ok: false };
        setGoalsState((prev) => ({
          ...prev,
          ownerId: userId,
          error: '',
          items: [created, ...(prev.ownerId === userId ? prev.items : [])],
        }));
        return { ok: true, data: created };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not create goal.');
        setGoalsState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  const updateGoal = useCallback(
    async (id, updates) => {
      const currentGoal = goals.find((g) => g.id === id) || null;
      try {
        const updated = await updateGoalForUser(userId, id, updates, currentGoal);
        if (userIdRef.current !== userId) return { ok: false };
        setGoalsState((prev) => ({
          ...prev,
          error: '',
          items: prev.items.map((g) => (g.id === id ? updated : g)),
        }));
        return { ok: true, data: updated };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not update goal.');
        setGoalsState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId, goals]
  );

  const deleteGoal = useCallback(
    async (id) => {
      try {
        await deleteGoalForUser(userId, id);
        if (userIdRef.current !== userId) return { ok: false };
        setGoalsState((prev) => ({
          ...prev,
          error: '',
          items: prev.items.filter((g) => g.id !== id),
        }));
        return { ok: true };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not delete goal.');
        setGoalsState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  // -------------------------------------------------------------------------
  // Journal CRUD (Supabase)
  // -------------------------------------------------------------------------
  const addJournalEntry = useCallback(
    async ({ title, content, mood }) => {
      try {
        const created = await createJournalForUser(userId, { title, content, mood });
        if (userIdRef.current !== userId) return { ok: false };
        setJournalState((prev) => ({
          ...prev,
          ownerId: userId,
          error: '',
          items: [created, ...(prev.ownerId === userId ? prev.items : [])],
        }));
        return { ok: true, data: created };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not save journal entry.');
        setJournalState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  const updateJournalEntry = useCallback(
    async (id, updates) => {
      try {
        const updated = await updateJournalForUser(userId, id, updates);
        if (userIdRef.current !== userId) return { ok: false };
        setJournalState((prev) => ({
          ...prev,
          error: '',
          items: prev.items.map((entry) => (entry.id === id ? updated : entry)),
        }));
        return { ok: true, data: updated };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not update journal entry.');
        setJournalState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  const deleteJournalEntry = useCallback(
    async (id) => {
      try {
        await deleteJournalForUser(userId, id);
        if (userIdRef.current !== userId) return { ok: false };
        setJournalState((prev) => ({
          ...prev,
          error: '',
          items: prev.items.filter((entry) => entry.id !== id),
        }));
        return { ok: true };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not delete journal entry.');
        setJournalState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  // -------------------------------------------------------------------------
  // Notes CRUD (Supabase)
  // -------------------------------------------------------------------------
  const addNote = useCallback(
    async ({ title, content, category, pinned = false }) => {
      try {
        const created = await createNoteForUser(userId, {
          title,
          content,
          category,
          pinned,
        });
        if (userIdRef.current !== userId) return { ok: false };
        setNotesState((prev) => ({
          ...prev,
          ownerId: userId,
          error: '',
          items: [created, ...(prev.ownerId === userId ? prev.items : [])],
        }));
        return { ok: true, data: created };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not add note.');
        setNotesState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  const updateNote = useCallback(
    async (id, updates) => {
      try {
        const updated = await updateNoteForUser(userId, id, updates);
        if (userIdRef.current !== userId) return { ok: false };
        setNotesState((prev) => ({
          ...prev,
          error: '',
          items: prev.items.map((note) => (note.id === id ? updated : note)),
        }));
        return { ok: true, data: updated };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not update note.');
        setNotesState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  const deleteNote = useCallback(
    async (id) => {
      try {
        await deleteNoteForUser(userId, id);
        if (userIdRef.current !== userId) return { ok: false };
        setNotesState((prev) => ({
          ...prev,
          error: '',
          items: prev.items.filter((note) => note.id !== id),
        }));
        return { ok: true };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not delete note.');
        setNotesState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  // -------------------------------------------------------------------------
  // Mood Tracking CRUD (Supabase)
  // -------------------------------------------------------------------------
  const addMoodEntry = useCallback(
    async ({ mood, score, note = '', date = getTodayISO() }) => {
      try {
        const created = await createMoodForUser(userId, { mood, score, note, date });
        if (userIdRef.current !== userId) return { ok: false };
        setMoodsState((prev) => ({
          ...prev,
          ownerId: userId,
          error: '',
          items: [created, ...(prev.ownerId === userId ? prev.items : [])],
        }));
        return { ok: true, data: created };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not log mood check-in.');
        setMoodsState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  const deleteMoodEntry = useCallback(
    async (id) => {
      try {
        await deleteMoodForUser(userId, id);
        if (userIdRef.current !== userId) return { ok: false };
        setMoodsState((prev) => ({
          ...prev,
          error: '',
          items: prev.items.filter((entry) => entry.id !== id),
        }));
        return { ok: true };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not delete mood entry.');
        setMoodsState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  // -------------------------------------------------------------------------
  // Daily Reflections CRUD (Supabase)
  // -------------------------------------------------------------------------
  const saveReflection = useCallback(
    async ({ date = getTodayISO(), gratitude, wentWell, couldImprove, feelingToday }) => {
      try {
        const saved = await upsertReflectionForUser(userId, {
          date,
          gratitude,
          wentWell,
          couldImprove,
          feelingToday,
        });
        if (userIdRef.current !== userId) return { ok: false };
        setReflectionsState((prev) => {
          const existingItems = prev.ownerId === userId ? prev.items : [];
          const exists = existingItems.some((r) => r.date === saved.date);
          const nextItems = exists
            ? existingItems.map((r) => (r.date === saved.date ? saved : r))
            : [saved, ...existingItems];
          return {
            ownerId: userId,
            error: '',
            refreshing: false,
            items: nextItems,
          };
        });
        return { ok: true, data: saved };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not save daily reflection.');
        setReflectionsState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  // -------------------------------------------------------------------------
  // AI Companion Conversations & Messages (Supabase)
  // -------------------------------------------------------------------------
  const createConversation = useCallback(
    async ({ title = 'New Conversation', mode = 'guidance', initialAiText = '' } = {}) => {
      try {
        const created = await createConversationForUser(userId, {
          title,
          mode,
          initialAiText,
        });
        if (userIdRef.current !== userId) return { ok: false };
        setConversationsState((prev) => ({
          ...prev,
          ownerId: userId,
          error: '',
          items: [created, ...(prev.ownerId === userId ? prev.items : [])],
        }));
        return { ok: true, data: created };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not create conversation.');
        setConversationsState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  const updateConversation = useCallback(
    async (conversationId, updates) => {
      try {
        const updatedRow = await updateConversationForUser(userId, conversationId, updates);
        if (userIdRef.current !== userId) return { ok: false };
        setConversationsState((prev) => ({
          ...prev,
          error: '',
          items: prev.items.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  title: updatedRow.title,
                  mode: updatedRow.mode,
                  updatedAt: updatedRow.updated_at,
                }
              : c
          ),
        }));
        return { ok: true, data: updatedRow };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not update conversation.');
        setConversationsState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  const deleteConversation = useCallback(
    async (conversationId) => {
      try {
        await deleteConversationForUser(userId, conversationId);
        if (userIdRef.current !== userId) return { ok: false };
        setConversationsState((prev) => ({
          ...prev,
          error: '',
          items: prev.items.filter((c) => c.id !== conversationId),
        }));
        return { ok: true };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not delete conversation.');
        setConversationsState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  const appendChatMessage = useCallback(
    async (conversationId, { sender, text, isMock = false }) => {
      try {
        const savedMsg = await appendChatMessageForUser(userId, conversationId, {
          sender,
          text,
          isMock,
        });
        if (userIdRef.current !== userId) return { ok: false };
        setConversationsState((prev) => ({
          ...prev,
          error: '',
          items: prev.items.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  updatedAt: savedMsg.timestamp,
                  messages: [...(Array.isArray(c.messages) ? c.messages : []), savedMsg],
                }
              : c
          ),
        }));
        return { ok: true, data: savedMsg };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not save message.');
        setConversationsState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  // -------------------------------------------------------------------------
  // Learning Progress (Supabase)
  // -------------------------------------------------------------------------
  const toggleBookmark = useCallback(
    async (articleId) => {
      const bookmarks = learningState.bookmarks || [];
      const completed = learningState.completed || [];
      const nextBookmarked = !bookmarks.includes(articleId);
      const isCompleted = completed.includes(articleId);

      try {
        await upsertLearningProgressForUser(userId, articleId, {
          bookmarked: nextBookmarked,
          completed: isCompleted,
        });
        if (userIdRef.current !== userId) return { ok: false };
        setLearningCloudState((prev) => {
          const curBookmarks = prev.ownerId === userId ? prev.data.bookmarks : [];
          const curCompleted = prev.ownerId === userId ? prev.data.completed : [];
          return {
            ownerId: userId,
            error: '',
            refreshing: false,
            data: {
              bookmarks: nextBookmarked
                ? [...new Set([...curBookmarks, articleId])]
                : curBookmarks.filter((id) => id !== articleId),
              completed: curCompleted,
            },
          };
        });
        return { ok: true };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not update bookmark.');
        setLearningCloudState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId, learningState]
  );

  const toggleArticleCompleted = useCallback(
    async (articleId) => {
      const bookmarks = learningState.bookmarks || [];
      const completed = learningState.completed || [];
      const isBookmarked = bookmarks.includes(articleId);
      const nextCompleted = !completed.includes(articleId);

      try {
        await upsertLearningProgressForUser(userId, articleId, {
          bookmarked: isBookmarked,
          completed: nextCompleted,
        });
        if (userIdRef.current !== userId) return { ok: false };
        setLearningCloudState((prev) => {
          const curBookmarks = prev.ownerId === userId ? prev.data.bookmarks : [];
          const curCompleted = prev.ownerId === userId ? prev.data.completed : [];
          return {
            ownerId: userId,
            error: '',
            refreshing: false,
            data: {
              bookmarks: curBookmarks,
              completed: nextCompleted
                ? [...new Set([...curCompleted, articleId])]
                : curCompleted.filter((id) => id !== articleId),
            },
          };
        });
        return { ok: true };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not update reading status.');
        setLearningCloudState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId, learningState]
  );

  // -------------------------------------------------------------------------
  // Non-database local helpers (activityLog, settings, notifications)
  // -------------------------------------------------------------------------
  const recordActivity = useCallback(
    (field) => {
      setActivityLog((prev) => ({
        ...prev,
        [field]: (prev?.[field] || 0) + 1,
      }));
    },
    [setActivityLog]
  );

  const markNotificationRead = useCallback(
    (id) => {
      setNotifications((prev) =>
        prev.map((notification) =>
          notification.id === id ? { ...notification, read: true } : notification
        )
      );
    },
    [setNotifications]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) =>
      prev.map((notification) => ({ ...notification, read: true }))
    );
  }, [setNotifications]);

  // Clear local non-cloud data only
  const clearLocalData = useCallback(() => {
    clearAllPGAData({ preserveAuth: true });
    setActivityLog({
      focusSessions: 0,
      breathingSessions: 0,
      groundingSessions: 0,
    });
    setSettings(DEFAULT_SETTINGS);
    setNotifications([]);
  }, [setActivityLog, setSettings, setNotifications]);

  const restoreSampleData = useCallback(() => {
    setActivityLog(DEFAULT_ACTIVITY);
    setNotifications(INITIAL_NOTIFICATIONS);
  }, [setActivityLog, setNotifications]);

  // -------------------------------------------------------------------------
  // Phase 12, 13, 14 CRUD & AI actions (User-isolated)
  // -------------------------------------------------------------------------
  const saveDailyPlanForDate = useCallback(
    async (planDate, planInput) => {
      if (!userId) return { ok: false, error: 'Please sign in first.' };
      try {
        const res = await saveDailyPlanForUser(userId, { ...planInput, planDate });
        if (userIdRef.current !== userId) return { ok: false };
        setDailyPlansState((prev) => ({
          ownerId: userId,
          plansByDate: {
            ...(prev.ownerId === userId ? prev.plansByDate : {}),
            [planDate]: res.plan,
          },
          storageMode: res.storageMode,
          error: '',
          refreshing: false,
        }));
        return { ok: true, plan: res.plan };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not save daily plan.');
        setDailyPlansState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  const generateDailyPlanForDate = useCallback(
    async ({
      accessToken,
      planDate,
      availableHours,
      startTime,
      endTime,
      commitments,
      preferences,
    }) => {
      if (!userId) return { ok: false, error: 'Please sign in first.' };
      try {
        const aiResult = await requestAiDailyPlan({
          accessToken,
          planDate,
          availableHours,
          startTime,
          endTime,
          commitments,
          preferences,
          tasks,
          goals,
        });

        const saveRes = await saveDailyPlanForDate(planDate, {
          planDate,
          availableHours,
          startTime,
          endTime,
          commitments,
          preferences,
          summary: aiResult.summary,
          generationSource: aiResult.generationSource,
          items: aiResult.activities,
        });

        if (!saveRes.ok) return saveRes;
        return {
          ok: true,
          plan: saveRes.plan,
          aiFallbackUsed: aiResult.aiFallbackUsed,
          fallbackReason: aiResult.fallbackReason,
        };
      } catch (err) {
        return {
          ok: false,
          error: err?.message || 'Could not generate daily plan.',
        };
      }
    },
    [userId, tasks, goals, saveDailyPlanForDate]
  );

  const generateWeeklyInsightForWeek = useCallback(
    async ({ accessToken, weekStart, weekEnd, currentStats, previousStats }) => {
      if (!userId) return { ok: false, error: 'Please sign in first.' };
      try {
        const aiResult = await requestWeeklyInsightsApi({
          accessToken,
          weekStart,
          weekEnd,
          privacyPreferences: insightsPrivacyPrefs,
          currentStats,
          previousStats,
        });

        const saved = await saveWeeklyInsightForUser(userId, {
          weekStart,
          weekEnd,
          aggregatedStats: currentStats,
          report: aiResult.report,
          privacySnapshot: insightsPrivacyPrefs,
          generationSource: aiResult.generationSource,
        });

        if (userIdRef.current !== userId) return { ok: false };
        setWeeklyInsightsState((prev) => {
          const existing =
            prev.ownerId === userId
              ? prev.reports.filter((r) => r.weekStart !== weekStart)
              : [];
          const next = [saved.reportRecord, ...existing].sort((a, b) =>
            b.weekStart.localeCompare(a.weekStart)
          );
          return {
            ownerId: userId,
            reports: next,
            storageMode: saved.storageMode,
            error: '',
            refreshing: false,
          };
        });

        return {
          ok: true,
          reportRecord: saved.reportRecord,
          aiFallbackUsed: aiResult.aiFallbackUsed,
          fallbackReason: aiResult.fallbackReason,
        };
      } catch (err) {
        return {
          ok: false,
          error: err?.message || 'Could not generate weekly report.',
        };
      }
    },
    [userId, insightsPrivacyPrefs]
  );

  const startJourney = useCallback(
    async (journeyId) => {
      if (!userId) return { ok: false, error: 'Please sign in first.' };
      try {
        const res = await createUserJourneyEnrolment(userId, journeyId);
        if (userIdRef.current !== userId) return { ok: false };
        setUserJourneysState((prev) => {
          const list = prev.ownerId === userId ? prev.items : [];
          const filtered = list.filter((i) => i.id !== res.enrolment.id);
          return {
            ownerId: userId,
            items: [res.enrolment, ...filtered],
            storageMode: res.storageMode,
            error: '',
            refreshing: false,
          };
        });
        return { ok: true, enrolment: res.enrolment };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not start journey.');
        setUserJourneysState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  const applyJourneyUpdate = useCallback(
    async (enrolmentId, patch) => {
      if (!userId) return { ok: false, error: 'Please sign in first.' };
      try {
        const res = await updateUserJourneyEnrolment(userId, enrolmentId, patch);
        if (userIdRef.current !== userId) return { ok: false };
        setUserJourneysState((prev) => ({
          ownerId: userId,
          items: (prev.ownerId === userId ? prev.items : []).map((i) =>
            i.id === enrolmentId ? res.enrolment : i
          ),
          storageMode: res.storageMode,
          error: '',
          refreshing: false,
        }));
        return { ok: true, enrolment: res.enrolment };
      } catch (err) {
        const message = formatSupabaseError(err, 'Could not update journey.');
        setUserJourneysState((prev) => ({ ...prev, error: message }));
        return { ok: false, error: message };
      }
    },
    [userId]
  );

  const pauseJourney = useCallback(
    (enrolmentId) => applyJourneyUpdate(enrolmentId, { status: 'paused' }),
    [applyJourneyUpdate]
  );

  const resumeJourney = useCallback(
    (enrolmentId) => applyJourneyUpdate(enrolmentId, { status: 'active' }),
    [applyJourneyUpdate]
  );

  const abandonJourney = useCallback(
    (enrolmentId) => applyJourneyUpdate(enrolmentId, { status: 'abandoned' }),
    [applyJourneyUpdate]
  );

  const restartJourney = useCallback(
    (journeyId) => startJourney(journeyId),
    [startJourney]
  );

  const saveJourneyDayProgress = useCallback(
    async ({ enrolmentId, dayNumber, durationDays, reflectionText, markComplete }) => {
      const target = userJourneys.find((j) => j.id === enrolmentId);
      if (!target) return { ok: false, error: 'Journey enrolment not found.' };

      const nextResponses = {
        ...(target.responses || {}),
        [String(dayNumber)]: {
          reflection: reflectionText,
          updatedAt: new Date().toISOString(),
        },
      };

      const nextCompleted = markComplete
        ? Array.from(new Set([...(target.completedDays || []), dayNumber])).sort(
            (a, b) => a - b
          )
        : target.completedDays || [];

      const allDone = nextCompleted.length >= durationDays;
      const nextCurrentDay = markComplete
        ? Math.min(durationDays, dayNumber + 1)
        : dayNumber;

      return applyJourneyUpdate(enrolmentId, {
        responses: nextResponses,
        completedDays: nextCompleted,
        currentDay: nextCurrentDay,
        status: allDone ? 'completed' : target.status === 'paused' ? 'active' : target.status,
        completedAt: allDone ? new Date().toISOString() : target.completedAt,
      });
    },
    [userJourneys, applyJourneyUpdate]
  );

  const value = useMemo(
    () => ({
      tasks,
      tasksLoading,
      tasksError,
      refreshTasks,
      toggleTask,
      addTask,
      updateTask,
      deleteTask,
      goals,
      goalsLoading,
      goalsError,
      refreshGoals,
      addGoal,
      updateGoal,
      deleteGoal,
      journalEntries,
      journalLoading,
      journalError,
      refreshJournal,
      addJournalEntry,
      updateJournalEntry,
      deleteJournalEntry,
      notes,
      notesLoading,
      notesError,
      refreshNotes,
      addNote,
      updateNote,
      deleteNote,
      moodEntries,
      moodsLoading,
      moodsError,
      refreshMoods,
      addMoodEntry,
      deleteMoodEntry,
      reflections,
      reflectionsLoading,
      reflectionsError,
      refreshReflections,
      saveReflection,
      conversations,
      conversationsLoading,
      conversationsError,
      refreshConversations,
      createConversation,
      updateConversation,
      deleteConversation,
      appendChatMessage,
      learningState,
      learningLoading,
      learningError,
      refreshLearning,
      toggleBookmark,
      toggleArticleCompleted,
      companionContextPrefs,
      toggleCompanionContextEnabled,
      toggleCompanionContextCategory,
      musicPrefs,
      selectedPlaylist,
      selectPlaylist,
      selectMusicCategory,
      updateMusicRecommendationInputs,
      isMusicPlayerOpen,
      isMusicPlayerExpanded,
      musicExpandedTab,
      setMusicPlayerExpanded,
      openMusicPlayer,
      closeMusicPlayer,
      playNextPlaylist,
      playPreviousPlaylist,
      activityLog,
      recordActivity,
      settings,
      setSettings,
      notifications,
      markNotificationRead,
      markAllNotificationsRead,
      clearLocalData,
      restoreSampleData,
      dailyPlansByDate,
      dailyPlannerLoading,
      dailyPlannerError,
      dailyPlannerStorageMode,
      saveDailyPlanForDate,
      generateDailyPlanForDate,
      weeklyInsightsReports,
      weeklyInsightsLoading,
      weeklyInsightsError,
      weeklyInsightsStorageMode,
      insightsPrivacyPrefs,
      setInsightsPrivacyPrefs,
      generateWeeklyInsightForWeek,
      userJourneys,
      userJourneysLoading,
      userJourneysError,
      userJourneysStorageMode,
      startJourney,
      pauseJourney,
      resumeJourney,
      abandonJourney,
      restartJourney,
      saveJourneyDayProgress,
    }),
    [
      tasks,
      tasksLoading,
      tasksError,
      refreshTasks,
      toggleTask,
      addTask,
      updateTask,
      deleteTask,
      goals,
      goalsLoading,
      goalsError,
      refreshGoals,
      addGoal,
      updateGoal,
      deleteGoal,
      journalEntries,
      journalLoading,
      journalError,
      refreshJournal,
      addJournalEntry,
      updateJournalEntry,
      deleteJournalEntry,
      notes,
      notesLoading,
      notesError,
      refreshNotes,
      addNote,
      updateNote,
      deleteNote,
      moodEntries,
      moodsLoading,
      moodsError,
      refreshMoods,
      addMoodEntry,
      deleteMoodEntry,
      reflections,
      reflectionsLoading,
      reflectionsError,
      refreshReflections,
      saveReflection,
      conversations,
      conversationsLoading,
      conversationsError,
      refreshConversations,
      createConversation,
      updateConversation,
      deleteConversation,
      appendChatMessage,
      learningState,
      learningLoading,
      learningError,
      refreshLearning,
      toggleBookmark,
      toggleArticleCompleted,
      companionContextPrefs,
      toggleCompanionContextEnabled,
      toggleCompanionContextCategory,
      musicPrefs,
      selectedPlaylist,
      selectPlaylist,
      selectMusicCategory,
      updateMusicRecommendationInputs,
      isMusicPlayerOpen,
      isMusicPlayerExpanded,
      musicExpandedTab,
      setMusicPlayerExpanded,
      openMusicPlayer,
      closeMusicPlayer,
      playNextPlaylist,
      playPreviousPlaylist,
      activityLog,
      recordActivity,
      settings,
      setSettings,
      notifications,
      markNotificationRead,
      markAllNotificationsRead,
      clearLocalData,
      restoreSampleData,
      dailyPlansByDate,
      dailyPlannerLoading,
      dailyPlannerError,
      dailyPlannerStorageMode,
      saveDailyPlanForDate,
      generateDailyPlanForDate,
      weeklyInsightsReports,
      weeklyInsightsLoading,
      weeklyInsightsError,
      weeklyInsightsStorageMode,
      insightsPrivacyPrefs,
      setInsightsPrivacyPrefs,
      generateWeeklyInsightForWeek,
      userJourneys,
      userJourneysLoading,
      userJourneysError,
      userJourneysStorageMode,
      startJourney,
      pauseJourney,
      resumeJourney,
      abandonJourney,
      restartJourney,
      saveJourneyDayProgress,
    ]
  );

  return (
    <AppDataContext.Provider value={value}>
      {children}
    </AppDataContext.Provider>
  );
}
