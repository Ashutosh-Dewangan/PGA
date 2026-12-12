import { supabase } from '../lib/supabase';
import { formatSupabaseError } from './tasksGoalsService';
import { buildClientDeterministicWeeklyInsights } from '../utils/weeklyInsightsUtils';

const DEFAULT_API_BASE_URL = 'http://localhost:5000/api';
const INSIGHTS_TIMEOUT_MS = 25000;

function getInsightsEndpoint() {
  const base = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(
    /\/+$/,
    ''
  );
  return `${base}/insights/generate`;
}

function isMissingRelationError(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    (msg.includes('weekly_insights') && msg.includes('does not exist'))
  );
}

function getLocalStorageKey(userId) {
  return `pga_weekly_insights_${userId || 'guest'}`;
}

function readLocalReports(userId) {
  if (!userId) return [];
  try {
    const raw = window.localStorage.getItem(getLocalStorageKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalReports(userId, reports) {
  if (!userId) return;
  try {
    window.localStorage.setItem(
      getLocalStorageKey(userId),
      JSON.stringify(reports.slice(0, 24))
    );
  } catch {
    // Ignore storage quota issues cleanly
  }
}

function mapReportFromDb(row) {
  return {
    id: row.id,
    weekStart: row.week_start,
    weekEnd: row.week_end,
    aggregatedStats: row.aggregated_stats || {},
    report: row.report || {},
    privacySnapshot: row.privacy_snapshot || { includeMood: false, includeJournal: false },
    generationSource: row.generation_source || 'gemini',
    updatedAt: row.updated_at || row.created_at,
  };
}

export async function loadWeeklyInsightsForUser(userId) {
  if (!userId) return { reports: [], storageMode: 'local' };

  try {
    const { data, error } = await supabase
      .from('weekly_insights')
      .select('*')
      .eq('user_id', userId)
      .order('week_start', { ascending: false })
      .limit(16);

    if (error) {
      if (isMissingRelationError(error)) {
        return { reports: readLocalReports(userId), storageMode: 'local' };
      }
      throw error;
    }

    return {
      reports: (data || []).map(mapReportFromDb),
      storageMode: 'supabase',
    };
  } catch (err) {
    if (isMissingRelationError(err)) {
      return { reports: readLocalReports(userId), storageMode: 'local' };
    }
    throw new Error(formatSupabaseError(err, 'Could not load weekly reports.'), {
      cause: err,
    });
  }
}

export async function saveWeeklyInsightForUser(userId, payload) {
  if (!userId) throw new Error('You must be signed in to save a weekly report.');

  const record = {
    id: payload.id || `insight-${payload.weekStart}`,
    weekStart: payload.weekStart,
    weekEnd: payload.weekEnd,
    aggregatedStats: payload.aggregatedStats || {},
    report: payload.report || {},
    privacySnapshot: payload.privacySnapshot || { includeMood: false, includeJournal: false },
    generationSource: payload.generationSource || 'gemini',
    updatedAt: new Date().toISOString(),
  };

  try {
    const { data, error } = await supabase
      .from('weekly_insights')
      .upsert(
        {
          user_id: userId,
          week_start: record.weekStart,
          week_end: record.weekEnd,
          aggregated_stats: record.aggregatedStats,
          report: record.report,
          privacy_snapshot: record.privacySnapshot,
          generation_source: record.generationSource,
        },
        { onConflict: 'user_id,week_start' }
      )
      .select()
      .single();

    if (error) {
      if (isMissingRelationError(error)) {
        const current = readLocalReports(userId).filter(
          (r) => r.weekStart !== record.weekStart
        );
        const updated = [record, ...current].sort((a, b) =>
          b.weekStart.localeCompare(a.weekStart)
        );
        writeLocalReports(userId, updated);
        return { reportRecord: record, storageMode: 'local' };
      }
      throw error;
    }

    return {
      reportRecord: mapReportFromDb(data),
      storageMode: 'supabase',
    };
  } catch (err) {
    if (isMissingRelationError(err)) {
      const current = readLocalReports(userId).filter(
        (r) => r.weekStart !== record.weekStart
      );
      const updated = [record, ...current].sort((a, b) =>
        b.weekStart.localeCompare(a.weekStart)
      );
      writeLocalReports(userId, updated);
      return { reportRecord: record, storageMode: 'local' };
    }
    throw new Error(formatSupabaseError(err, 'Could not save weekly report.'), {
      cause: err,
    });
  }
}

export async function requestWeeklyInsightsApi({
  accessToken,
  weekStart,
  weekEnd,
  privacyPreferences,
  currentStats,
  previousStats,
  forceDeterministic = false,
}) {
  if (!accessToken) {
    throw new Error('Please sign in again to generate Weekly Personal Insights.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), INSIGHTS_TIMEOUT_MS);

  try {
    const response = await fetch(getInsightsEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        weekStart,
        weekEnd,
        privacyPreferences: {
          includeMood: privacyPreferences?.includeMood === true,
          includeJournal: privacyPreferences?.includeJournal === true,
        },
        clientFocusSessions: currentStats?.focusSessions || 0,
        clientPlannerSummary: {
          current: {
            total: currentStats?.plannerTotal || 0,
            completed: currentStats?.plannerCompleted || 0,
          },
          previous: {
            total: previousStats?.plannerTotal || 0,
            completed: previousStats?.plannerCompleted || 0,
          },
        },
        forceDeterministic,
      }),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new Error(data?.error || 'Could not generate weekly insights.');
    }

    if (!response.ok) {
      return buildClientDeterministicWeeklyInsights({
        weekStart,
        weekEnd,
        stats: currentStats,
        previousStats,
        privacyPreferences,
      });
    }

    return {
      report: data.report,
      generationSource: data.generationSource || 'gemini',
      aiFallbackUsed: Boolean(data.aiFallbackUsed),
      fallbackReason: data.fallbackReason || '',
    };
  } catch (err) {
    if (err.name === 'AbortError' || err instanceof TypeError) {
      return buildClientDeterministicWeeklyInsights({
        weekStart,
        weekEnd,
        stats: currentStats,
        previousStats,
        privacyPreferences,
      });
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
