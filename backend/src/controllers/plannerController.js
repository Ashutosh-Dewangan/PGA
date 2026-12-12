import {
  generateDailyPlan,
  parseTimeToMinutes,
} from '../services/plannerAiService.js';

function isValidIsoDate(val) {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim());
}

function sanitizeCommitments(rawCommitments) {
  if (!Array.isArray(rawCommitments)) return [];
  return rawCommitments
    .slice(0, 10)
    .map((c) => {
      if (!c || typeof c !== 'object') return null;
      const title = typeof c.title === 'string' ? c.title.trim().slice(0, 120) : '';
      const startMin = parseTimeToMinutes(c.startTime);
      const endMin = parseTimeToMinutes(c.endTime);
      if (!title || startMin === null || endMin === null || endMin <= startMin) {
        return null;
      }
      return {
        id: typeof c.id === 'string' ? c.id.slice(0, 64) : undefined,
        title,
        startTime: c.startTime.trim(),
        endTime: c.endTime.trim(),
      };
    })
    .filter(Boolean);
}

export async function postGenerateDailyPlan(req, res, next) {
  try {
    const body = req.body || {};
    if (typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object.' });
    }

    const planDate = isValidIsoDate(body.planDate)
      ? body.planDate.trim()
      : new Date().toISOString().slice(0, 10);

    const startTime = typeof body.startTime === 'string' ? body.startTime.trim() : '09:00';
    const endTime = typeof body.endTime === 'string' ? body.endTime.trim() : '18:00';
    const startMin = parseTimeToMinutes(startTime);
    const endMin = parseTimeToMinutes(endTime);

    if (startMin === null || endMin === null || endMin <= startMin + 15) {
      return res.status(400).json({
        error: 'startTime and endTime must be valid HH:MM times with endTime at least 15 minutes after startTime.',
      });
    }

    const availableHoursRaw = Number(body.availableHours ?? 4);
    if (!Number.isFinite(availableHoursRaw) || availableHoursRaw < 0.5 || availableHoursRaw > 16) {
      return res.status(400).json({
        error: 'availableHours must be between 0.5 and 16 hours.',
      });
    }

    const preferences =
      typeof body.preferences === 'string' ? body.preferences.trim().slice(0, 400) : '';
    const commitments = sanitizeCommitments(body.commitments);
    const forceDeterministic = body.forceDeterministic === true;

    // Fetch authoritative user-owned tasks & goals via RLS-enforced req.supabase
    const [tasksRes, goalsRes] = await Promise.all([
      req.supabase
        .from('tasks')
        .select('id, title, completed, due_date, created_at')
        .eq('user_id', req.user.id)
        .order('created_at', { ascending: false })
        .limit(40),
      req.supabase
        .from('goals')
        .select('id, title, category, priority, progress, completed, deadline, created_at')
        .eq('user_id', req.user.id)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    if (tasksRes.error) {
      return res.status(502).json({ error: 'Unable to load your tasks for planning.' });
    }
    if (goalsRes.error) {
      return res.status(502).json({ error: 'Unable to load your goals for planning.' });
    }

    const dbTasks = (tasksRes.data || []).map((row) => ({
      id: String(row.id),
      title: String(row.title || '').trim(),
      completed: Boolean(row.completed),
      dueDate: row.due_date || null,
    }));

    const dbGoals = (goalsRes.data || []).map((row) => ({
      id: String(row.id),
      title: String(row.title || '').trim(),
      category: row.category || 'Personal',
      priority: row.priority || 'Medium',
      progress: Number(row.progress || 0),
      completed: Boolean(row.completed),
      deadline: row.deadline || null,
    }));

    const result = await generateDailyPlan({
      planDate,
      availableHours: availableHoursRaw,
      startTime,
      endTime,
      tasks: dbTasks,
      goals: dbGoals,
      commitments,
      preferences,
      forceDeterministic,
    });

    return res.status(200).json({
      planDate,
      availableHours: availableHoursRaw,
      startTime,
      endTime,
      ...result,
    });
  } catch (err) {
    return next(err);
  }
}
