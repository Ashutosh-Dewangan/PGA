import { supabase } from '../lib/supabase';
import { formatSupabaseError } from './tasksGoalsService';

const DEFAULT_API_BASE_URL = 'http://localhost:5000/api';
const JOURNEY_ASSIST_TIMEOUT_MS = 25000;

function getJourneyAssistEndpoint() {
  const base = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(
    /\/+$/,
    ''
  );
  return `${base}/journeys/assist`;
}

function isMissingRelationError(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    (msg.includes('user_journeys') && msg.includes('does not exist'))
  );
}

function getLocalStorageKey(userId) {
  return `pga_user_journeys_${userId || 'guest'}`;
}

function readLocalJourneys(userId) {
  if (!userId) return [];
  try {
    const raw = window.localStorage.getItem(getLocalStorageKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalJourneys(userId, list) {
  if (!userId) return;
  try {
    window.localStorage.setItem(getLocalStorageKey(userId), JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

function mapJourneyFromDb(row) {
  return {
    id: row.id,
    journeyId: row.journey_id,
    status: row.status || 'active',
    currentDay: Number(row.current_day || 1),
    completedDays: Array.isArray(row.completed_days) ? row.completed_days : [],
    responses: row.responses && typeof row.responses === 'object' ? row.responses : {},
    startedAt: row.started_at || row.created_at,
    completedAt: row.completed_at || null,
    updatedAt: row.updated_at || row.created_at,
  };
}

export async function loadUserJourneysForUser(userId) {
  if (!userId) return { journeys: [], storageMode: 'local' };

  try {
    const { data, error } = await supabase
      .from('user_journeys')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) {
      if (isMissingRelationError(error)) {
        return { journeys: readLocalJourneys(userId), storageMode: 'local' };
      }
      throw error;
    }

    return {
      journeys: (data || []).map(mapJourneyFromDb),
      storageMode: 'supabase',
    };
  } catch (err) {
    if (isMissingRelationError(err)) {
      return { journeys: readLocalJourneys(userId), storageMode: 'local' };
    }
    throw new Error(formatSupabaseError(err, 'Could not load guided journeys.'), {
      cause: err,
    });
  }
}

export async function createUserJourneyEnrolment(userId, journeyId) {
  if (!userId) throw new Error('You must be signed in to start a journey.');

  const nowIso = new Date().toISOString();
  const draft = {
    id: `journey-${journeyId}-${Date.now()}`,
    journeyId,
    status: 'active',
    currentDay: 1,
    completedDays: [],
    responses: {},
    startedAt: nowIso,
    completedAt: null,
    updatedAt: nowIso,
  };

  try {
    const { data, error } = await supabase
      .from('user_journeys')
      .insert({
        user_id: userId,
        journey_id: journeyId,
        status: 'active',
        current_day: 1,
        completed_days: [],
        responses: {},
        started_at: nowIso,
      })
      .select()
      .single();

    if (error) {
      if (isMissingRelationError(error)) {
        const current = readLocalJourneys(userId);
        const existingActive = current.find(
          (j) => j.journeyId === journeyId && ['active', 'paused'].includes(j.status)
        );
        if (existingActive) {
          return { enrolment: existingActive, storageMode: 'local' };
        }
        const next = [draft, ...current];
        writeLocalJourneys(userId, next);
        return { enrolment: draft, storageMode: 'local' };
      }
      if (String(error.code) === '23505') {
        const { data: existingRow, error: fetchErr } = await supabase
          .from('user_journeys')
          .select('*')
          .eq('user_id', userId)
          .eq('journey_id', journeyId)
          .in('status', ['active', 'paused'])
          .maybeSingle();
        if (!fetchErr && existingRow) {
          return { enrolment: mapJourneyFromDb(existingRow), storageMode: 'supabase' };
        }
      }
      throw error;
    }

    return { enrolment: mapJourneyFromDb(data), storageMode: 'supabase' };
  } catch (err) {
    if (isMissingRelationError(err)) {
      const current = readLocalJourneys(userId);
      const existingActive = current.find(
        (j) => j.journeyId === journeyId && ['active', 'paused'].includes(j.status)
      );
      if (existingActive) {
        return { enrolment: existingActive, storageMode: 'local' };
      }
      const next = [draft, ...current];
      writeLocalJourneys(userId, next);
      return { enrolment: draft, storageMode: 'local' };
    }
    throw new Error(formatSupabaseError(err, 'Could not start journey.'), {
      cause: err,
    });
  }
}

export async function updateUserJourneyEnrolment(userId, enrolmentId, patch) {
  if (!userId || !enrolmentId) {
    throw new Error('Invalid journey enrolment update request.');
  }

  const nowIso = new Date().toISOString();
  const dbPatch = {};
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.currentDay !== undefined) dbPatch.current_day = Number(patch.currentDay);
  if (patch.completedDays !== undefined) dbPatch.completed_days = patch.completedDays;
  if (patch.responses !== undefined) dbPatch.responses = patch.responses;
  if (patch.completedAt !== undefined) dbPatch.completed_at = patch.completedAt;

  try {
    const { data, error } = await supabase
      .from('user_journeys')
      .update(dbPatch)
      .eq('id', enrolmentId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      if (isMissingRelationError(error)) {
        const list = readLocalJourneys(userId);
        let updatedItem = null;
        const nextList = list.map((item) => {
          if (item.id !== enrolmentId) return item;
          updatedItem = { ...item, ...patch, updatedAt: nowIso };
          return updatedItem;
        });
        writeLocalJourneys(userId, nextList);
        return { enrolment: updatedItem, storageMode: 'local' };
      }
      throw error;
    }

    return { enrolment: mapJourneyFromDb(data), storageMode: 'supabase' };
  } catch (err) {
    if (isMissingRelationError(err)) {
      const list = readLocalJourneys(userId);
      let updatedItem = null;
      const nextList = list.map((item) => {
        if (item.id !== enrolmentId) return item;
        updatedItem = { ...item, ...patch, updatedAt: nowIso };
        return updatedItem;
      });
      writeLocalJourneys(userId, nextList);
      return { enrolment: updatedItem, storageMode: 'local' };
    }
    throw new Error(formatSupabaseError(err, 'Could not update journey progress.'), {
      cause: err,
    });
  }
}

function buildClientJourneyFallback({ action, dayNumber, dayTitle, guidedActivity, reflectionQuestions, userReflection }) {
  const firstQ = reflectionQuestions?.[0] || 'What felt most honest in today’s prompt?';
  if (action === 'explain') {
    return {
      reply: `Day ${dayNumber} ("${dayTitle}") invites calm observation around: "${guidedActivity}". Take it one concrete observation at a time rather than aiming for a big breakthrough.`,
      generationSource: 'deterministic',
      aiFallbackUsed: true,
    };
  }
  if (action === 'explore') {
    return {
      reply: `Try approaching "${firstQ}" using two real examples from this week: one moment that felt steadier and one moment that felt draining.`,
      generationSource: 'deterministic',
      aiFallbackUsed: true,
    };
  }
  if (action === 'summarize') {
    return {
      reply: userReflection?.trim()
        ? `Key reflection takeaway for Day ${dayNumber}: notice how naming concrete details already builds clarity. Consider saving one sentence from your notes into My Journal.`
        : 'Write a few sentences in your reflection box first so I can help summarise your main takeaway.',
      generationSource: 'deterministic',
      aiFallbackUsed: true,
    };
  }
  return {
    reply: `Spend 5 quiet minutes reading today’s activity once, jot rough honest bullets without editing, and pause with one gentle breath before finishing.`,
    generationSource: 'deterministic',
    aiFallbackUsed: true,
  };
}

export async function requestJourneyAiHelp({
  accessToken,
  action,
  journeyTitle,
  dayNumber,
  dayTitle,
  introduction,
  guidedActivity,
  reflectionQuestions,
  userReflection,
}) {
  if (!accessToken) {
    throw new Error('Please sign in again to use Journey AI assistance.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), JOURNEY_ASSIST_TIMEOUT_MS);

  try {
    const response = await fetch(getJourneyAssistEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        action,
        journeyTitle,
        dayNumber,
        dayTitle,
        introduction,
        guidedActivity,
        reflectionQuestions,
        userReflection,
      }),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new Error(data?.error || 'Could not process journey assistance request.');
    }

    if (!response.ok) {
      return buildClientJourneyFallback({
        action,
        dayNumber,
        dayTitle,
        guidedActivity,
        reflectionQuestions,
        userReflection,
      });
    }

    return {
      reply: data.reply || '',
      generationSource: data.generationSource || 'gemini',
      aiFallbackUsed: Boolean(data.aiFallbackUsed),
    };
  } catch (err) {
    if (err.name === 'AbortError' || err instanceof TypeError) {
      return buildClientJourneyFallback({
        action,
        dayNumber,
        dayTitle,
        guidedActivity,
        reflectionQuestions,
        userReflection,
      });
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
