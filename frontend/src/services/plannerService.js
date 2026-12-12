import { supabase } from '../lib/supabase';
import { formatSupabaseError } from './tasksGoalsService';
import {
  buildClientDeterministicFallbackPlan,
  sortPlanItems,
} from '../utils/plannerUtils';

const DEFAULT_API_BASE_URL = 'http://localhost:5000/api';
const PLANNER_TIMEOUT_MS = 25000;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toNullableUuid(val) {
  return typeof val === 'string' && UUID_REGEX.test(val.trim()) ? val.trim() : null;
}

function getPlannerEndpoint() {
  const base = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(
    /\/+$/,
    ''
  );
  return `${base}/planner/generate`;
}

function isMissingRelationError(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    (msg.includes('daily_plans') && msg.includes('does not exist'))
  );
}

function getLocalStorageKey(userId) {
  return `pga_daily_plans_${userId || 'guest'}`;
}

function readLocalPlansMap(userId) {
  if (!userId) return {};
  try {
    const raw = window.localStorage.getItem(getLocalStorageKey(userId));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalPlan(userId, plan) {
  if (!userId || !plan?.planDate) return;
  try {
    const map = readLocalPlansMap(userId);
    map[plan.planDate] = plan;
    window.localStorage.setItem(getLocalStorageKey(userId), JSON.stringify(map));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function mapItemFromDb(row) {
  return {
    id: row.id,
    planId: row.plan_id,
    taskId: row.task_id || null,
    goalId: row.goal_id || null,
    title: row.title || '',
    startTime: String(row.start_time || '09:00').slice(0, 5),
    endTime: String(row.end_time || '09:30').slice(0, 5),
    durationMinutes: Number(row.duration_minutes || 30),
    category: row.category || 'task',
    priority: row.priority || 'Medium',
    rationale: row.rationale || '',
    status: row.status || 'pending',
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: row.created_at,
  };
}

function mapPlanFromDb(planRow, itemRows = []) {
  return {
    id: planRow.id,
    planDate: planRow.plan_date,
    availableHours: Number(planRow.available_hours ?? 4),
    startTime: String(planRow.start_time || '09:00').slice(0, 5),
    endTime: String(planRow.end_time || '18:00').slice(0, 5),
    commitments: Array.isArray(planRow.commitments) ? planRow.commitments : [],
    preferences: planRow.preferences || '',
    summary: planRow.summary || '',
    generationSource: planRow.generation_source || 'gemini',
    updatedAt: planRow.updated_at || planRow.created_at,
    items: sortPlanItems(itemRows.map(mapItemFromDb)),
  };
}

export async function loadAllDailyPlansForUser(userId) {
  if (!userId) return { plansByDate: {}, storageMode: 'local' };

  try {
    const { data: planRows, error: planErr } = await supabase
      .from('daily_plans')
      .select('*')
      .eq('user_id', userId)
      .order('plan_date', { ascending: false })
      .limit(30);

    if (planErr) {
      if (isMissingRelationError(planErr)) {
        return { plansByDate: readLocalPlansMap(userId), storageMode: 'local' };
      }
      throw planErr;
    }

    if (!planRows || planRows.length === 0) {
      return { plansByDate: {}, storageMode: 'supabase' };
    }

    const planIds = planRows.map((p) => p.id);
    const { data: itemRows, error: itemErr } = await supabase
      .from('daily_plan_items')
      .select('*')
      .eq('user_id', userId)
      .in('plan_id', planIds)
      .order('sort_order', { ascending: true });

    if (itemErr) {
      if (isMissingRelationError(itemErr)) {
        return { plansByDate: readLocalPlansMap(userId), storageMode: 'local' };
      }
      throw itemErr;
    }

    const itemsByPlanId = {};
    (itemRows || []).forEach((row) => {
      if (!itemsByPlanId[row.plan_id]) itemsByPlanId[row.plan_id] = [];
      itemsByPlanId[row.plan_id].push(row);
    });

    const plansByDate = {};
    planRows.forEach((planRow) => {
      plansByDate[planRow.plan_date] = mapPlanFromDb(
        planRow,
        itemsByPlanId[planRow.id] || []
      );
    });

    return { plansByDate, storageMode: 'supabase' };
  } catch (err) {
    if (isMissingRelationError(err)) {
      return { plansByDate: readLocalPlansMap(userId), storageMode: 'local' };
    }
    throw new Error(formatSupabaseError(err, 'Could not load your daily plans.'), {
      cause: err,
    });
  }
}

export async function saveDailyPlanForUser(userId, planInput) {
  if (!userId) throw new Error('You must be signed in to save a daily plan.');

  const sortedItems = sortPlanItems(planInput.items || []).map((item, idx) => ({
    ...item,
    sortOrder: idx,
  }));

  const normalizedPlan = {
    id: planInput.id || `plan-${planInput.planDate}`,
    planDate: planInput.planDate,
    availableHours: Number(planInput.availableHours ?? 4),
    startTime: planInput.startTime || '09:00',
    endTime: planInput.endTime || '18:00',
    commitments: Array.isArray(planInput.commitments) ? planInput.commitments : [],
    preferences: planInput.preferences || '',
    summary: planInput.summary || '',
    generationSource: planInput.generationSource || 'manual',
    updatedAt: new Date().toISOString(),
    items: sortedItems,
  };

  try {
    const { data: upsertedPlan, error: upsertErr } = await supabase
      .from('daily_plans')
      .upsert(
        {
          user_id: userId,
          plan_date: normalizedPlan.planDate,
          available_hours: normalizedPlan.availableHours,
          start_time: normalizedPlan.startTime,
          end_time: normalizedPlan.endTime,
          commitments: normalizedPlan.commitments,
          preferences: normalizedPlan.preferences,
          summary: normalizedPlan.summary,
          generation_source: normalizedPlan.generationSource,
        },
        { onConflict: 'user_id,plan_date' }
      )
      .select()
      .single();

    if (upsertErr) {
      if (isMissingRelationError(upsertErr)) {
        writeLocalPlan(userId, normalizedPlan);
        return { plan: normalizedPlan, storageMode: 'local' };
      }
      throw upsertErr;
    }

    const planId = upsertedPlan.id;

    // Replace items cleanly for this user-owned plan
    const { error: deleteErr } = await supabase
      .from('daily_plan_items')
      .delete()
      .eq('plan_id', planId)
      .eq('user_id', userId);

    if (deleteErr) throw deleteErr;

    let savedItems = [];
    if (sortedItems.length > 0) {
      const insertPayload = sortedItems.map((item, idx) => ({
        plan_id: planId,
        user_id: userId,
        task_id: toNullableUuid(item.taskId),
        goal_id: toNullableUuid(item.goalId),
        title: String(item.title || '').trim().slice(0, 140),
        start_time: item.startTime,
        end_time: item.endTime,
        duration_minutes: Math.max(5, Number(item.durationMinutes || 30)),
        category: item.category || 'task',
        priority: item.priority || 'Medium',
        rationale: String(item.rationale || '').slice(0, 260),
        status: ['pending', 'completed', 'skipped'].includes(item.status)
          ? item.status
          : 'pending',
        sort_order: idx,
      }));

      const { data: insertedRows, error: insertErr } = await supabase
        .from('daily_plan_items')
        .insert(insertPayload)
        .select();

      if (insertErr) throw insertErr;
      savedItems = sortPlanItems((insertedRows || []).map(mapItemFromDb));
    }

    return {
      plan: {
        ...mapPlanFromDb(upsertedPlan, []),
        items: savedItems,
      },
      storageMode: 'supabase',
    };
  } catch (err) {
    if (isMissingRelationError(err)) {
      writeLocalPlan(userId, normalizedPlan);
      return { plan: normalizedPlan, storageMode: 'local' };
    }
    throw new Error(formatSupabaseError(err, 'Could not save daily plan.'), {
      cause: err,
    });
  }
}

export async function requestAiDailyPlan({
  accessToken,
  planDate,
  availableHours,
  startTime,
  endTime,
  commitments,
  preferences,
  tasks,
  goals,
  forceDeterministic = false,
}) {
  if (!accessToken) {
    throw new Error('Please sign in again to generate your Daily Plan.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PLANNER_TIMEOUT_MS);

  try {
    const response = await fetch(getPlannerEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        planDate,
        availableHours,
        startTime,
        endTime,
        commitments,
        preferences,
        forceDeterministic,
      }),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new Error(data?.error || 'Unable to generate daily schedule.');
    }

    if (!response.ok) {
      const clientFallback = buildClientDeterministicFallbackPlan({
        planDate,
        availableHours,
        startTime,
        endTime,
        tasks,
        goals,
        commitments,
        preferences,
      });
      return {
        ...clientFallback,
        fallbackReason: data?.error || `Backend returned ${response.status}; using deterministic schedule.`,
      };
    }

    return {
      planDate: data.planDate || planDate,
      availableHours: data.availableHours ?? availableHours,
      startTime: data.startTime || startTime,
      endTime: data.endTime || endTime,
      summary: data.summary || '',
      activities: Array.isArray(data.activities) ? data.activities : [],
      generationSource: data.generationSource || 'gemini',
      aiFallbackUsed: Boolean(data.aiFallbackUsed),
      fallbackReason: data.fallbackReason || '',
    };
  } catch (err) {
    if (err.name === 'AbortError' || err instanceof TypeError) {
      const clientFallback = buildClientDeterministicFallbackPlan({
        planDate,
        availableHours,
        startTime,
        endTime,
        tasks,
        goals,
        commitments,
        preferences,
      });
      return {
        ...clientFallback,
        fallbackReason:
          err.name === 'AbortError'
            ? 'AI planner timed out; using deterministic schedule.'
            : 'Backend server unreachable; using deterministic schedule.',
      };
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
