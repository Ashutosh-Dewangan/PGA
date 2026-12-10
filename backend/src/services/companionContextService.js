/**
 * Companion Personal Context Service (Phase 8.4)
 *
 * Retrieves selective, bounded PGA user data ONLY when:
 * 1. The user explicitly enables personal context (disabled by default).
 * 2. The specific data category is opted-in by the user.
 * 3. The category is appropriate for the active companion mode.
 *
 * Security: Uses ONLY the authenticated user's JWT-scoped Supabase client (req.supabase)
 * and req.user.id so PostgreSQL RLS policies remain strictly enforced.
 */

export const CONTEXT_CATEGORY_KEYS = [
  'tasks',
  'goals',
  'moods',
  'reflections',
  'journal',
];

const MODE_ALLOWED_CATEGORIES = {
  productivity_assistant: new Set(['tasks', 'goals']),
  personal_guidance: new Set(['goals', 'tasks']),
  emotional_support: new Set(['moods', 'reflections', 'journal']),
};

function clampText(value, maxLen = 160) {
  if (typeof value !== 'string') return '';
  const cleaned = value.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 3)}...` : cleaned;
}

export function normalizeContextPreferences(rawPrefs) {
  if (!rawPrefs || typeof rawPrefs !== 'object' || Array.isArray(rawPrefs)) {
    return {
      enabled: false,
      categories: {
        tasks: false,
        goals: false,
        moods: false,
        reflections: false,
        journal: false,
      },
    };
  }

  const enabled = rawPrefs.enabled === true;
  const rawCats =
    rawPrefs.categories &&
    typeof rawPrefs.categories === 'object' &&
    !Array.isArray(rawPrefs.categories)
      ? rawPrefs.categories
      : {};

  return {
    enabled,
    categories: {
      tasks: enabled && rawCats.tasks === true,
      goals: enabled && rawCats.goals === true,
      moods: enabled && rawCats.moods === true,
      reflections: enabled && rawCats.reflections === true,
      journal: enabled && rawCats.journal === true,
    },
  };
}

export async function fetchSelectiveCompanionContext({
  supabase,
  userId,
  canonicalMode,
  contextPreferences,
}) {
  const prefs = normalizeContextPreferences(contextPreferences);
  if (!prefs.enabled || !supabase || !userId) {
    return {
      enabled: false,
      usedCategories: [],
      contextBlock: '',
    };
  }

  const modeAllowed = MODE_ALLOWED_CATEGORIES[canonicalMode] || new Set();
  const requestedCategories = CONTEXT_CATEGORY_KEYS.filter(
    (key) => prefs.categories[key] === true && modeAllowed.has(key)
  );

  if (requestedCategories.length === 0) {
    return {
      enabled: true,
      usedCategories: [],
      contextBlock: '',
    };
  }

  const sections = [];
  const usedCategories = [];

  const tasksQuery = async () => {
    const { data, error } = await supabase
      .from('tasks')
      .select('title, completed, due_date')
      .eq('user_id', userId)
      .order('completed', { ascending: true })
      .order('created_at', { ascending: false })
      .limit(8);

    if (error) {
      console.error('[PGA Context Query Warning]', { category: 'tasks', code: error.code || null });
      return;
    }

    if (data && data.length > 0) {
      const lines = data.map((t) => {
        const status = t.completed ? 'done' : 'pending';
        const due = t.due_date ? ` (due ${t.due_date})` : '';
        return `- [${status}] ${clampText(t.title, 100)}${due}`;
      });
      sections.push(`Recent Tasks:\n${lines.join('\n')}`);
      usedCategories.push('tasks');
    }
  };

  const goalsQuery = async () => {
    const { data, error } = await supabase
      .from('goals')
      .select('title, category, priority, progress, deadline, completed')
      .eq('user_id', userId)
      .order('completed', { ascending: true })
      .order('deadline', { ascending: true })
      .limit(5);

    if (error) {
      console.error('[PGA Context Query Warning]', { category: 'goals', code: error.code || null });
      return;
    }

    if (data && data.length > 0) {
      const lines = data.map((g) => {
        const status = g.completed ? 'completed' : `${g.progress ?? 0}%`;
        const due = g.deadline ? `, due ${g.deadline}` : '';
        return `- ${clampText(g.title, 110)} (${g.category}, ${g.priority} priority, ${status}${due})`;
      });
      sections.push(`Current Goals:\n${lines.join('\n')}`);
      usedCategories.push('goals');
    }
  };

  const moodsQuery = async () => {
    const { data, error } = await supabase
      .from('mood_logs')
      .select('log_date, mood, score, note')
      .eq('user_id', userId)
      .order('log_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(5);

    if (error) {
      console.error('[PGA Context Query Warning]', { category: 'moods', code: error.code || null });
      return;
    }

    if (data && data.length > 0) {
      const lines = data.map((m) => {
        const noteSnippet = clampText(m.note, 100);
        return `- ${m.log_date}: ${m.mood} (${m.score}/100)${noteSnippet ? ` — "${noteSnippet}"` : ''}`;
      });
      sections.push(`Recent Mood Check-ins:\n${lines.join('\n')}`);
      usedCategories.push('moods');
    }
  };

  const reflectionsQuery = async () => {
    const { data, error } = await supabase
      .from('daily_reflections')
      .select('reflection_date, feeling_today, gratitude, went_well, could_improve')
      .eq('user_id', userId)
      .order('reflection_date', { ascending: false })
      .limit(2);

    if (error) {
      console.error('[PGA Context Query Warning]', {
        category: 'reflections',
        code: error.code || null,
      });
      return;
    }

    if (data && data.length > 0) {
      const lines = data.map((r) => {
        const parts = [];
        if (r.feeling_today) parts.push(`Feeling: ${clampText(r.feeling_today, 90)}`);
        if (r.gratitude) parts.push(`Gratitude: ${clampText(r.gratitude, 90)}`);
        if (r.went_well) parts.push(`Went well: ${clampText(r.went_well, 90)}`);
        if (r.could_improve) parts.push(`Improve: ${clampText(r.could_improve, 90)}`);
        return `- ${r.reflection_date}: ${parts.join(' | ')}`;
      });
      sections.push(`Recent Daily Reflections:\n${lines.join('\n')}`);
      usedCategories.push('reflections');
    }
  };

  const journalQuery = async () => {
    const { data, error } = await supabase
      .from('journal_entries')
      .select('title, mood, content, updated_at')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(2);

    if (error) {
      console.error('[PGA Context Query Warning]', { category: 'journal', code: error.code || null });
      return;
    }

    if (data && data.length > 0) {
      const lines = data.map((j) => {
        const dateStr = typeof j.updated_at === 'string' ? j.updated_at.slice(0, 10) : '';
        return `- ${dateStr} [${j.mood || 'Calm'}] "${clampText(j.title, 80)}": ${clampText(j.content, 180)}`;
      });
      sections.push(`Recent Opted-In Journal Snippets:\n${lines.join('\n')}`);
      usedCategories.push('journal');
    }
  };

  const runners = {
    tasks: tasksQuery,
    goals: goalsQuery,
    moods: moodsQuery,
    reflections: reflectionsQuery,
    journal: journalQuery,
  };

  await Promise.all(requestedCategories.map((cat) => runners[cat]()));

  if (sections.length === 0) {
    return {
      enabled: true,
      usedCategories: [],
      contextBlock: '',
    };
  }

  const contextBlock = [
    'USER-APPROVED PGA PERSONAL CONTEXT (use only when relevant to the user message; never fabricate details beyond what is listed below):',
    ...sections,
  ].join('\n\n');

  return {
    enabled: true,
    usedCategories,
    contextBlock,
  };
}
