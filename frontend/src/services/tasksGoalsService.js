import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { INITIAL_TASKS, INITIAL_GOALS, GOAL_CATEGORIES } from '../data/seedData';
import { readStorage, writeStorage, STORAGE_KEYS } from '../utils/storage';

const VALID_PRIORITIES = new Set(['High', 'Medium', 'Low']);
const VALID_CATEGORIES = new Set(GOAL_CATEGORIES);

function requireClientAndUser(userId) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase client is not configured.');
  }
  if (!userId) {
    throw new Error('You must be signed in to access your tasks and goals.');
  }
}

export function formatSupabaseError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  const message = error.message || String(error);
  const lower = message.toLowerCase();

  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Network error while connecting to Supabase. Please check your connection and try again.';
  }
  if (lower.includes('jwt') || lower.includes('expired')) {
    return 'Your session has expired. Please sign in again.';
  }
  if (lower.includes('row-level security')) {
    return 'You do not have permission to modify this record.';
  }
  return message;
}

// ---------------------------------------------------------------------------
// Mappers (DB <-> UI shape)
// ---------------------------------------------------------------------------

export function mapTaskFromDb(row) {
  return {
    id: row.id,
    userId: row.user_id,
    text: row.title,
    done: Boolean(row.completed),
    dueDate: row.due_date || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapGoalFromDb(row) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description || '',
    category: VALID_CATEGORIES.has(row.category) ? row.category : 'Personal',
    priority: VALID_PRIORITIES.has(row.priority) ? row.priority : 'Medium',
    deadline: row.deadline || '',
    progress: Number.isFinite(Number(row.progress)) ? Number(row.progress) : 0,
    completed: Boolean(row.completed),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function normalizeGoalPayload(goalInput) {
  const title = (goalInput.title || '').trim();
  if (!title) {
    throw new Error('Goal title cannot be empty.');
  }

  const rawProgress = Number(goalInput.progress ?? 0);
  const clampedProgress = Math.max(0, Math.min(100, Math.round(Number.isFinite(rawProgress) ? rawProgress : 0)));
  const completed =
    typeof goalInput.completed === 'boolean' && goalInput.progress === undefined
      ? goalInput.completed
      : clampedProgress >= 100;

  return {
    title,
    description: (goalInput.description || '').trim(),
    category: VALID_CATEGORIES.has(goalInput.category) ? goalInput.category : 'Personal',
    priority: VALID_PRIORITIES.has(goalInput.priority) ? goalInput.priority : 'Medium',
    deadline: goalInput.deadline ? goalInput.deadline : null,
    progress: completed && goalInput.progress === undefined ? 100 : clampedProgress,
    completed,
  };
}

// ---------------------------------------------------------------------------
// Safe one-time migration helpers (never delete localStorage, never overwrite cloud)
// ---------------------------------------------------------------------------

function isSampleOnlyTasks(localTasks) {
  if (!Array.isArray(localTasks) || localTasks.length === 0) return true;
  if (localTasks.length !== INITIAL_TASKS.length) return false;
  return localTasks.every((item) => {
    const sample = INITIAL_TASKS.find((s) => s.id === item.id);
    return sample && sample.text === item.text && Boolean(sample.done) === Boolean(item.done);
  });
}

function isSampleOnlyGoals(localGoals) {
  if (!Array.isArray(localGoals) || localGoals.length === 0) return true;
  if (localGoals.length !== INITIAL_GOALS.length) return false;
  return localGoals.every((item) => {
    const sample = INITIAL_GOALS.find((s) => s.id === item.id);
    return (
      sample &&
      sample.title === item.title &&
      (sample.description || '') === (item.description || '') &&
      Number(sample.progress) === Number(item.progress) &&
      Boolean(sample.completed) === Boolean(item.completed)
    );
  });
}

async function migrateLocalTasksIfNeeded(userId, existingCloudRows) {
  const flagKey = `pga_migrated_tasks_${userId}`;
  if (readStorage(flagKey, false) === true) {
    return existingCloudRows;
  }

  if (existingCloudRows.length > 0) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const localTasks = readStorage(STORAGE_KEYS.TASKS, null);
  if (!Array.isArray(localTasks) || isSampleOnlyTasks(localTasks)) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const rowsToInsert = localTasks
    .map((t) => ({
      user_id: userId,
      title: (t.text || t.title || '').trim(),
      completed: Boolean(t.done ?? t.completed),
      due_date: t.dueDate || null,
    }))
    .filter((row) => row.title.length > 0);

  if (rowsToInsert.length === 0) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const { data: inserted, error } = await supabase
    .from('tasks')
    .insert(rowsToInsert)
    .select('*');

  if (error) {
    console.warn('Local tasks migration skipped:', error.message);
    return existingCloudRows;
  }

  writeStorage(flagKey, true);
  return inserted || existingCloudRows;
}

async function migrateLocalGoalsIfNeeded(userId, existingCloudRows) {
  const flagKey = `pga_migrated_goals_${userId}`;
  if (readStorage(flagKey, false) === true) {
    return existingCloudRows;
  }

  if (existingCloudRows.length > 0) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const localGoals = readStorage(STORAGE_KEYS.GOALS, null);
  if (!Array.isArray(localGoals) || isSampleOnlyGoals(localGoals)) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const rowsToInsert = [];
  for (const g of localGoals) {
    const title = (g.title || '').trim();
    if (!title) continue;
    const normalized = normalizeGoalPayload({
      title,
      description: g.description,
      category: g.category,
      priority: g.priority,
      deadline: g.deadline,
      progress: g.progress,
      completed: g.completed,
    });
    rowsToInsert.push({ user_id: userId, ...normalized });
  }

  if (rowsToInsert.length === 0) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const { data: inserted, error } = await supabase
    .from('goals')
    .insert(rowsToInsert)
    .select('*');

  if (error) {
    console.warn('Local goals migration skipped:', error.message);
    return existingCloudRows;
  }

  writeStorage(flagKey, true);
  return inserted || existingCloudRows;
}

// ---------------------------------------------------------------------------
// Tasks CRUD
// ---------------------------------------------------------------------------

export async function fetchUserTasks(userId) {
  requireClientAndUser(userId);

  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) throw error;

  const syncedRows = await migrateLocalTasksIfNeeded(userId, data || []);
  return syncedRows.map(mapTaskFromDb);
}

export async function createTaskForUser(userId, text, dueDate = null) {
  requireClientAndUser(userId);
  const title = (text || '').trim();
  if (!title) {
    throw new Error('Task title cannot be empty.');
  }

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: userId,
      title,
      completed: false,
      due_date: dueDate || null,
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapTaskFromDb(data);
}

export async function updateTaskForUser(userId, taskId, updates) {
  requireClientAndUser(userId);
  const payload = {};
  if (updates.text !== undefined) {
    const trimmed = updates.text.trim();
    if (!trimmed) throw new Error('Task title cannot be empty.');
    payload.title = trimmed;
  }
  if (updates.done !== undefined) {
    payload.completed = Boolean(updates.done);
  }
  if (updates.dueDate !== undefined) {
    payload.due_date = updates.dueDate || null;
  }

  const { data, error } = await supabase
    .from('tasks')
    .update(payload)
    .eq('id', taskId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return mapTaskFromDb(data);
}

export async function deleteTaskForUser(userId, taskId) {
  requireClientAndUser(userId);

  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId)
    .eq('user_id', userId);

  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Goals CRUD
// ---------------------------------------------------------------------------

export async function fetchUserGoals(userId) {
  requireClientAndUser(userId);

  const { data, error } = await supabase
    .from('goals')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  const syncedRows = await migrateLocalGoalsIfNeeded(userId, data || []);
  return syncedRows.map(mapGoalFromDb);
}

export async function createGoalForUser(userId, goalInput) {
  requireClientAndUser(userId);
  const payload = normalizeGoalPayload(goalInput);

  const { data, error } = await supabase
    .from('goals')
    .insert({
      user_id: userId,
      ...payload,
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapGoalFromDb(data);
}

export async function updateGoalForUser(userId, goalId, updates, currentGoal = null) {
  requireClientAndUser(userId);
  const payload = {};

  if (updates.title !== undefined) {
    const trimmed = updates.title.trim();
    if (!trimmed) throw new Error('Goal title cannot be empty.');
    payload.title = trimmed;
  }
  if (updates.description !== undefined) {
    payload.description = updates.description.trim();
  }
  if (updates.category !== undefined) {
    payload.category = VALID_CATEGORIES.has(updates.category)
      ? updates.category
      : 'Personal';
  }
  if (updates.priority !== undefined) {
    payload.priority = VALID_PRIORITIES.has(updates.priority)
      ? updates.priority
      : 'Medium';
  }
  if (updates.deadline !== undefined) {
    payload.deadline = updates.deadline ? updates.deadline : null;
  }

  if (typeof updates.progress === 'number') {
    const clamped = Math.max(0, Math.min(100, Math.round(updates.progress)));
    payload.progress = clamped;
    payload.completed = clamped >= 100;
  } else if (typeof updates.completed === 'boolean') {
    payload.completed = updates.completed;
    payload.progress = updates.completed
      ? 100
      : Math.min(currentGoal?.progress ?? 75, 75);
  }

  const { data, error } = await supabase
    .from('goals')
    .update(payload)
    .eq('id', goalId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return mapGoalFromDb(data);
}

export async function deleteGoalForUser(userId, goalId) {
  requireClientAndUser(userId);

  const { error } = await supabase
    .from('goals')
    .delete()
    .eq('id', goalId)
    .eq('user_id', userId);

  if (error) throw error;
}
