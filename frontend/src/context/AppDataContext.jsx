import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { AppDataContext } from './contexts';
import { useAuth } from '../hooks/useAppContexts';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { STORAGE_KEYS, clearAllPGAData } from '../utils/storage';
import {
  INITIAL_MOODS,
  INITIAL_JOURNAL,
  INITIAL_NOTES,
  INITIAL_REFLECTIONS,
  INITIAL_CONVERSATIONS,
  INITIAL_NOTIFICATIONS,
} from '../data/seedData';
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

const DEFAULT_LEARNING = {
  bookmarks: ['art-1'],
  completed: ['art-2'],
};

const DEFAULT_ACTIVITY = {
  focusSessions: 4,
  breathingSessions: 3,
  groundingSessions: 2,
};

export function AppDataProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id || null;
  const userIdRef = useRef(userId);
  userIdRef.current = userId;

  // Supabase-backed Tasks state
  const [tasksState, setTasksState] = useState({
    ownerId: null,
    items: [],
    error: '',
    refreshing: false,
  });

  // Supabase-backed Goals state
  const [goalsState, setGoalsState] = useState({
    ownerId: null,
    items: [],
    error: '',
    refreshing: false,
  });

  // Remaining local modules (unchanged in Phase 7)
  const [moodEntries, setMoodEntries] = useLocalStorage(STORAGE_KEYS.MOODS, INITIAL_MOODS);
  const [journalEntries, setJournalEntries] = useLocalStorage(STORAGE_KEYS.JOURNAL, INITIAL_JOURNAL);
  const [notes, setNotes] = useLocalStorage(STORAGE_KEYS.NOTES, INITIAL_NOTES);
  const [reflections, setReflections] = useLocalStorage(STORAGE_KEYS.REFLECTIONS, INITIAL_REFLECTIONS);
  const [conversations, setConversations] = useLocalStorage(
    STORAGE_KEYS.CONVERSATIONS,
    INITIAL_CONVERSATIONS
  );
  const [notifications, setNotifications] = useLocalStorage(
    STORAGE_KEYS.NOTIFICATIONS,
    INITIAL_NOTIFICATIONS
  );
  const [learningState, setLearningState] = useLocalStorage(
    STORAGE_KEYS.LEARNING,
    DEFAULT_LEARNING
  );
  const [activityLog, setActivityLog] = useLocalStorage(
    STORAGE_KEYS.ACTIVITY,
    DEFAULT_ACTIVITY
  );
  const [settings, setSettings] = useLocalStorage(
    STORAGE_KEYS.SETTINGS,
    DEFAULT_SETTINGS
  );

  // Load Tasks & Goals whenever authenticated user changes
  useEffect(() => {
    if (!userId) return undefined;
    let active = true;

    const loadTasks = async () => {
      try {
        const items = await fetchUserTasks(userId);
        if (!active || userIdRef.current !== userId) return;
        setTasksState({ ownerId: userId, items, error: '', refreshing: false });
      } catch (err) {
        if (!active || userIdRef.current !== userId) return;
        setTasksState((prev) => ({
          ownerId: userId,
          items: prev.ownerId === userId ? prev.items : [],
          error: formatSupabaseError(err, 'Could not load your tasks.'),
          refreshing: false,
        }));
      }
    };

    const loadGoals = async () => {
      try {
        const items = await fetchUserGoals(userId);
        if (!active || userIdRef.current !== userId) return;
        setGoalsState({ ownerId: userId, items, error: '', refreshing: false });
      } catch (err) {
        if (!active || userIdRef.current !== userId) return;
        setGoalsState((prev) => ({
          ownerId: userId,
          items: prev.ownerId === userId ? prev.items : [],
          error: formatSupabaseError(err, 'Could not load your goals.'),
          refreshing: false,
        }));
      }
    };

    loadTasks();
    loadGoals();

    return () => {
      active = false;
    };
  }, [userId]);

  // Derived user-isolated views (prevents cross-user leakage or stale memory on logout)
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

  const refreshTasks = useCallback(async () => {
    if (!userId) return;
    setTasksState((prev) => ({
      ...prev,
      ownerId: userId,
      error: '',
      refreshing: true,
    }));
    try {
      const items = await fetchUserTasks(userId);
      if (userIdRef.current !== userId) return;
      setTasksState({ ownerId: userId, items, error: '', refreshing: false });
    } catch (err) {
      if (userIdRef.current !== userId) return;
      setTasksState((prev) => ({
        ...prev,
        ownerId: userId,
        error: formatSupabaseError(err, 'Could not refresh tasks.'),
        refreshing: false,
      }));
    }
  }, [userId]);

  const refreshGoals = useCallback(async () => {
    if (!userId) return;
    setGoalsState((prev) => ({
      ...prev,
      ownerId: userId,
      error: '',
      refreshing: true,
    }));
    try {
      const items = await fetchUserGoals(userId);
      if (userIdRef.current !== userId) return;
      setGoalsState({ ownerId: userId, items, error: '', refreshing: false });
    } catch (err) {
      if (userIdRef.current !== userId) return;
      setGoalsState((prev) => ({
        ...prev,
        ownerId: userId,
        error: formatSupabaseError(err, 'Could not refresh goals.'),
        refreshing: false,
      }));
    }
  }, [userId]);

  // Tasks CRUD (Supabase)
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

  // Goals CRUD (Supabase)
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

  // Mood entries (unchanged localStorage module)
  const addMoodEntry = useCallback(
    ({ mood, score, note = '', date = getTodayISO() }) => {
      const entry = {
        id: `mood-${Date.now()}`,
        date,
        mood,
        score,
        note: note.trim(),
        createdAt: new Date().toISOString(),
      };
      setMoodEntries((prev) => [entry, ...prev]);
    },
    [setMoodEntries]
  );

  const deleteMoodEntry = useCallback(
    (id) => {
      setMoodEntries((prev) => prev.filter((entry) => entry.id !== id));
    },
    [setMoodEntries]
  );

  // Journal (unchanged localStorage module)
  const addJournalEntry = useCallback(
    ({ title, content, mood }) => {
      const now = new Date().toISOString();
      setJournalEntries((prev) => [
        {
          id: `journal-${Date.now()}`,
          title: title.trim(),
          content: content.trim(),
          mood: mood || 'Calm',
          createdAt: now,
          updatedAt: now,
        },
        ...prev,
      ]);
    },
    [setJournalEntries]
  );

  const updateJournalEntry = useCallback(
    (id, updates) => {
      const now = new Date().toISOString();
      setJournalEntries((prev) =>
        prev.map((entry) =>
          entry.id === id ? { ...entry, ...updates, updatedAt: now } : entry
        )
      );
    },
    [setJournalEntries]
  );

  const deleteJournalEntry = useCallback(
    (id) => {
      setJournalEntries((prev) => prev.filter((entry) => entry.id !== id));
    },
    [setJournalEntries]
  );

  // Notes (unchanged localStorage module)
  const addNote = useCallback(
    ({ title, content, category, pinned = false }) => {
      const now = new Date().toISOString();
      setNotes((prev) => [
        {
          id: `note-${Date.now()}`,
          title: title.trim(),
          content: content.trim(),
          category: category || 'Personal',
          pinned,
          createdAt: now,
          updatedAt: now,
        },
        ...prev,
      ]);
    },
    [setNotes]
  );

  const updateNote = useCallback(
    (id, updates) => {
      const now = new Date().toISOString();
      setNotes((prev) =>
        prev.map((note) =>
          note.id === id ? { ...note, ...updates, updatedAt: now } : note
        )
      );
    },
    [setNotes]
  );

  const deleteNote = useCallback(
    (id) => {
      setNotes((prev) => prev.filter((note) => note.id !== id));
    },
    [setNotes]
  );

  // Daily reflections (unchanged localStorage module)
  const saveReflection = useCallback(
    ({ date = getTodayISO(), gratitude, wentWell, couldImprove, feelingToday }) => {
      const now = new Date().toISOString();
      setReflections((prev) => {
        const exists = prev.find((reflection) => reflection.date === date);
        if (exists) {
          return prev.map((reflection) =>
            reflection.date === date
              ? {
                  ...reflection,
                  gratitude,
                  wentWell,
                  couldImprove,
                  feelingToday,
                  updatedAt: now,
                }
              : reflection
          );
        }
        return [
          {
            id: `ref-${Date.now()}`,
            date,
            gratitude,
            wentWell,
            couldImprove,
            feelingToday,
            updatedAt: now,
          },
          ...prev,
        ];
      });
    },
    [setReflections]
  );

  // Learning (unchanged localStorage module)
  const toggleBookmark = useCallback(
    (articleId) => {
      setLearningState((prev) => {
        const bookmarks = Array.isArray(prev?.bookmarks) ? prev.bookmarks : [];
        const exists = bookmarks.includes(articleId);
        return {
          ...prev,
          bookmarks: exists
            ? bookmarks.filter((id) => id !== articleId)
            : [...bookmarks, articleId],
        };
      });
    },
    [setLearningState]
  );

  const toggleArticleCompleted = useCallback(
    (articleId) => {
      setLearningState((prev) => {
        const completed = Array.isArray(prev?.completed) ? prev.completed : [];
        const exists = completed.includes(articleId);
        return {
          ...prev,
          completed: exists
            ? completed.filter((id) => id !== articleId)
            : [...completed, articleId],
        };
      });
    },
    [setLearningState]
  );

  // Activity log
  const recordActivity = useCallback(
    (field) => {
      setActivityLog((prev) => ({
        ...prev,
        [field]: (prev?.[field] || 0) + 1,
      }));
    },
    [setActivityLog]
  );

  // Notifications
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

  // Clear local data (leaves cloud-backed Tasks & Goals intact)
  const clearLocalData = useCallback(() => {
    clearAllPGAData({ preserveAuth: true });
    setMoodEntries([]);
    setJournalEntries([]);
    setNotes([]);
    setReflections([]);
    setConversations([
      {
        id: `conv-${Date.now()}`,
        title: 'Fresh Conversation',
        mode: 'guidance',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [
          {
            id: `msg-${Date.now()}`,
            sender: 'ai',
            text: 'Fresh space ready! Share what is on your mind or select a mode above.',
            timestamp: new Date().toISOString(),
            isMock: true,
          },
        ],
      },
    ]);
    setLearningState({ bookmarks: [], completed: [] });
    setActivityLog({
      focusSessions: 0,
      breathingSessions: 0,
      groundingSessions: 0,
    });
    setSettings(DEFAULT_SETTINGS);
    setNotifications([]);
  }, [
    setMoodEntries,
    setJournalEntries,
    setNotes,
    setReflections,
    setConversations,
    setLearningState,
    setActivityLog,
    setSettings,
    setNotifications,
  ]);

  // Restore sample data for local modules (does not overwrite cloud Tasks & Goals)
  const restoreSampleData = useCallback(() => {
    setMoodEntries(INITIAL_MOODS);
    setJournalEntries(INITIAL_JOURNAL);
    setNotes(INITIAL_NOTES);
    setReflections(INITIAL_REFLECTIONS);
    setConversations(INITIAL_CONVERSATIONS);
    setLearningState(DEFAULT_LEARNING);
    setActivityLog(DEFAULT_ACTIVITY);
    setNotifications(INITIAL_NOTIFICATIONS);
  }, [
    setMoodEntries,
    setJournalEntries,
    setNotes,
    setReflections,
    setConversations,
    setLearningState,
    setActivityLog,
    setNotifications,
  ]);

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
      moodEntries,
      addMoodEntry,
      deleteMoodEntry,
      journalEntries,
      addJournalEntry,
      updateJournalEntry,
      deleteJournalEntry,
      notes,
      addNote,
      updateNote,
      deleteNote,
      reflections,
      saveReflection,
      conversations,
      setConversations,
      learningState,
      toggleBookmark,
      toggleArticleCompleted,
      activityLog,
      recordActivity,
      settings,
      setSettings,
      notifications,
      markNotificationRead,
      markAllNotificationsRead,
      clearLocalData,
      restoreSampleData,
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
      moodEntries,
      addMoodEntry,
      deleteMoodEntry,
      journalEntries,
      addJournalEntry,
      updateJournalEntry,
      deleteJournalEntry,
      notes,
      addNote,
      updateNote,
      deleteNote,
      reflections,
      saveReflection,
      conversations,
      setConversations,
      learningState,
      toggleBookmark,
      toggleArticleCompleted,
      activityLog,
      recordActivity,
      settings,
      setSettings,
      notifications,
      markNotificationRead,
      markAllNotificationsRead,
      clearLocalData,
      restoreSampleData,
    ]
  );

  return (
    <AppDataContext.Provider value={value}>
      {children}
    </AppDataContext.Provider>
  );
}
