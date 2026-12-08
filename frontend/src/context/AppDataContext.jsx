
import { useMemo, useCallback } from 'react';
import { AppDataContext } from './contexts';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { STORAGE_KEYS, clearAllPGAData } from '../utils/storage';
import {
  INITIAL_TASKS,
  INITIAL_GOALS,
  INITIAL_MOODS,
  INITIAL_JOURNAL,
  INITIAL_NOTES,
  INITIAL_REFLECTIONS,
  INITIAL_CONVERSATIONS,
  INITIAL_NOTIFICATIONS,
} from '../data/seedData';
import { getTodayISO } from '../utils/dateUtils';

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
  // Array-based data
  const [tasks, setTasks] = useLocalStorage(STORAGE_KEYS.TASKS, INITIAL_TASKS);
  const [goals, setGoals] = useLocalStorage(STORAGE_KEYS.GOALS, INITIAL_GOALS);
  const [moodEntries, setMoodEntries] = useLocalStorage(STORAGE_KEYS.MOODS, INITIAL_MOODS);
  const [journalEntries, setJournalEntries] = useLocalStorage(STORAGE_KEYS.JOURNAL, INITIAL_JOURNAL);
  const [notes, setNotes] = useLocalStorage(STORAGE_KEYS.NOTES, INITIAL_NOTES);
  const [reflections, setReflections] = useLocalStorage(STORAGE_KEYS.REFLECTIONS, INITIAL_REFLECTIONS);
  const [conversations, setConversations] = useLocalStorage(STORAGE_KEYS.CONVERSATIONS, INITIAL_CONVERSATIONS);
  const [notifications, setNotifications] = useLocalStorage(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);

  // Object-based data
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

  // Tasks
  const toggleTask = useCallback(
    (id) => {
      setTasks((prev) =>
        prev.map((task) =>
          task.id === id ? { ...task, done: !task.done } : task
        )
      );
    },
    [setTasks]
  );

  const addTask = useCallback(
    (text) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      setTasks((prev) => [
        ...prev,
        { id: `task-${Date.now()}`, text: trimmed, done: false },
      ]);
    },
    [setTasks]
  );

  const deleteTask = useCallback(
    (id) => {
      setTasks((prev) => prev.filter((task) => task.id !== id));
    },
    [setTasks]
  );

  // Goals
  const addGoal = useCallback(
    (goalInput) => {
      const newGoal = {
        id: `goal-${Date.now()}`,
        title: goalInput.title.trim(),
        description: goalInput.description?.trim() || '',
        category: goalInput.category || 'Personal',
        priority: goalInput.priority || 'Medium',
        deadline: goalInput.deadline || '',
        progress: Number(goalInput.progress ?? 0),
        completed: Number(goalInput.progress ?? 0) >= 100,
        createdAt: getTodayISO(),
      };

      setGoals((prev) => [newGoal, ...prev]);
    },
    [setGoals]
  );

  const updateGoal = useCallback(
    (id, updates) => {
      setGoals((prev) =>
        prev.map((goal) => {
          if (goal.id !== id) return goal;

          const next = { ...goal, ...updates };

          if (typeof updates.progress === 'number') {
            next.completed = updates.progress >= 100;
          }

          if (
            typeof updates.completed === 'boolean' &&
            updates.progress === undefined
          ) {
            next.progress = updates.completed
              ? 100
              : Math.min(goal.progress, 75);
          }

          return next;
        })
      );
    },
    [setGoals]
  );

  const deleteGoal = useCallback(
    (id) => {
      setGoals((prev) => prev.filter((goal) => goal.id !== id));
    },
    [setGoals]
  );

  // Mood entries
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

  // Journal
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
          entry.id === id
            ? { ...entry, ...updates, updatedAt: now }
            : entry
        )
      );
    },
    [setJournalEntries]
  );

  const deleteJournalEntry = useCallback(
    (id) => {
      setJournalEntries((prev) =>
        prev.filter((entry) => entry.id !== id)
      );
    },
    [setJournalEntries]
  );

  // Notes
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
          note.id === id
            ? { ...note, ...updates, updatedAt: now }
            : note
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

  // Daily reflections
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

  // Learning
  const toggleBookmark = useCallback(
    (articleId) => {
      setLearningState((prev) => {
        const bookmarks = Array.isArray(prev?.bookmarks)
          ? prev.bookmarks
          : [];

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
        const completed = Array.isArray(prev?.completed)
          ? prev.completed
          : [];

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
          notification.id === id
            ? { ...notification, read: true }
            : notification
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

  // Clear local data
  const clearLocalData = useCallback(() => {
    clearAllPGAData({ preserveAuth: true });

    setTasks([]);
    setGoals([]);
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
    setTasks,
    setGoals,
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

  // Restore sample data
  const restoreSampleData = useCallback(() => {
    setTasks(INITIAL_TASKS);
    setGoals(INITIAL_GOALS);
    setMoodEntries(INITIAL_MOODS);
    setJournalEntries(INITIAL_JOURNAL);
    setNotes(INITIAL_NOTES);
    setReflections(INITIAL_REFLECTIONS);
    setConversations(INITIAL_CONVERSATIONS);
    setLearningState(DEFAULT_LEARNING);
    setActivityLog(DEFAULT_ACTIVITY);
    setNotifications(INITIAL_NOTIFICATIONS);
  }, [
    setTasks,
    setGoals,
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
      toggleTask,
      addTask,
      deleteTask,
      goals,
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
      toggleTask,
      addTask,
      deleteTask,
      goals,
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
