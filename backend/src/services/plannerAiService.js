import { generateGeminiResponse } from './geminiClient.js';

export function parseTimeToMinutes(hhmm) {
  if (typeof hhmm !== 'string' || !/^\d{2}:\d{2}$/.test(hhmm.trim())) return null;
  const [h, m] = hhmm.trim().split(':').map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function minutesToTime(totalMinutes) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function scoreTaskPriority(task, planDate) {
  let score = task.dueDate ? 20 : 5;
  if (task.dueDate) {
    if (task.dueDate < planDate) score += 60;
    else if (task.dueDate === planDate) score += 45;
    else score += 15;
  }
  return score;
}

function scoreGoalPriority(goal, planDate) {
  let score = goal.priority === 'High' ? 40 : goal.priority === 'Low' ? 10 : 25;
  if (goal.deadline) {
    if (goal.deadline <= planDate) score += 40;
    else score += 15;
  }
  return score;
}

/**
 * Normalizes activities into non-overlapping slots within [windowStart, windowEnd],
 * keeping commitments anchored and fitting work blocks inside open gaps.
 */
export function resolveScheduleConflicts({
  activities,
  commitments = [],
  startTime = '09:00',
  endTime = '18:00',
}) {
  const windowStart = parseTimeToMinutes(startTime) ?? 9 * 60;
  const windowEnd = Math.max(windowStart + 30, parseTimeToMinutes(endTime) ?? 18 * 60);

  const reserved = commitments
    .map((c, idx) => {
      const s = parseTimeToMinutes(c.startTime);
      const e = parseTimeToMinutes(c.endTime);
      if (s === null || e === null || e <= s) return null;
      const clampedStart = Math.max(windowStart, s);
      const clampedEnd = Math.min(windowEnd, e);
      if (clampedEnd <= clampedStart) return null;
      return {
        id: c.id || `commit-${idx + 1}`,
        taskId: null,
        goalId: null,
        title: String(c.title || 'Existing Commitment').trim().slice(0, 140),
        startMinutes: clampedStart,
        endMinutes: clampedEnd,
        startTime: minutesToTime(clampedStart),
        endTime: minutesToTime(clampedEnd),
        durationMinutes: clampedEnd - clampedStart,
        category: 'commitment',
        priority: 'High',
        rationale: 'Reserved time for your existing commitment.',
        status: 'pending',
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.startMinutes - b.startMinutes);

  // Merge/dedupe overlapping commitments cleanly
  const fixedBlocks = [];
  for (const block of reserved) {
    const prev = fixedBlocks[fixedBlocks.length - 1];
    if (prev && block.startMinutes < prev.endMinutes) {
      const shiftedStart = prev.endMinutes;
      const shiftedEnd = Math.min(windowEnd, shiftedStart + block.durationMinutes);
      if (shiftedEnd > shiftedStart) {
        fixedBlocks.push({
          ...block,
          startMinutes: shiftedStart,
          endMinutes: shiftedEnd,
          startTime: minutesToTime(shiftedStart),
          endTime: minutesToTime(shiftedEnd),
          durationMinutes: shiftedEnd - shiftedStart,
        });
      }
    } else {
      fixedBlocks.push(block);
    }
  }

  const placed = [...fixedBlocks];
  const reservedTitleSet = new Set(
    fixedBlocks.map((b) => String(b.title || '').trim().toLowerCase()).filter(Boolean)
  );

  const findNextSlot = (duration) => {
    const occupied = [...placed].sort((a, b) => a.startMinutes - b.startMinutes);
    let cursor = windowStart;
    for (const block of occupied) {
      if (block.startMinutes - cursor >= duration) {
        return cursor;
      }
      cursor = Math.max(cursor, block.endMinutes);
    }
    if (windowEnd - cursor >= duration) {
      return cursor;
    }
    return null;
  };

  for (const item of activities) {
    if (!item || item.category === 'commitment') continue;
    const candidateTitle = String(item.title || '').trim().toLowerCase();
    if (candidateTitle && reservedTitleSet.has(candidateTitle)) continue;
    const duration = Math.max(10, Math.min(180, Number(item.durationMinutes) || 30));
    const slotStart = findNextSlot(duration);
    if (slotStart === null) continue;

    placed.push({
      id: item.id,
      taskId: item.taskId || null,
      goalId: item.goalId || null,
      title: String(item.title || 'Planned Focus Block').trim().slice(0, 140),
      startMinutes: slotStart,
      endMinutes: slotStart + duration,
      startTime: minutesToTime(slotStart),
      endTime: minutesToTime(slotStart + duration),
      durationMinutes: duration,
      category: item.category || 'custom',
      priority: item.priority || 'Medium',
      rationale: String(item.rationale || '').trim().slice(0, 220),
      status: item.status === 'completed' || item.status === 'skipped' ? item.status : 'pending',
    });
  }

  return placed
    .sort((a, b) => a.startMinutes - b.startMinutes)
    .map((item, idx) => ({
      id: item.id || `plan-item-${idx + 1}`,
      taskId: item.taskId || null,
      goalId: item.goalId || null,
      title: item.title,
      startTime: item.startTime,
      endTime: item.endTime,
      durationMinutes: item.durationMinutes,
      category: item.category,
      priority: item.priority,
      rationale: item.rationale,
      status: item.status,
      sortOrder: idx,
    }));
}

export function buildDeterministicDailyPlan({
  planDate,
  availableHours = 6,
  startTime = '09:00',
  endTime = '18:00',
  tasks = [],
  goals = [],
  commitments = [],
  preferences = '',
}) {
  const maxWorkMinutes = Math.max(30, Math.min(12 * 60, Math.round(availableHours * 60)));
  const candidates = [];

  const pendingTasks = tasks
    .filter((t) => !t.completed)
    .sort((a, b) => scoreTaskPriority(b, planDate) - scoreTaskPriority(a, planDate));

  for (const t of pendingTasks) {
    const dueLabel = t.dueDate ? ` (due ${t.dueDate})` : '';
    candidates.push({
      taskId: t.id,
      goalId: null,
      title: t.title,
      durationMinutes: 40,
      category: 'task',
      priority: t.dueDate && t.dueDate <= planDate ? 'High' : 'Medium',
      rationale: t.dueDate
        ? `Prioritised task with upcoming deadline${dueLabel}.`
        : 'Existing pending task from your PGA Task List.',
    });
  }

  const activeGoals = goals
    .filter((g) => !g.completed)
    .sort((a, b) => scoreGoalPriority(b, planDate) - scoreGoalPriority(a, planDate))
    .slice(0, 3);

  for (const g of activeGoals) {
    candidates.push({
      taskId: null,
      goalId: g.id,
      title: `Work session: ${g.title}`,
      durationMinutes: 45,
      category: 'goal',
      priority: g.priority || 'Medium',
      rationale: `Advances active ${g.priority || 'Medium'}-priority goal (${g.progress ?? 0}% complete${g.deadline ? `, due ${g.deadline}` : ''}).`,
    });
  }

  if (candidates.length === 0) {
    candidates.push(
      {
        taskId: null,
        goalId: null,
        title: 'Review priorities & capture top 3 tasks',
        durationMinutes: 25,
        category: 'custom',
        priority: 'Medium',
        rationale: 'No pending tasks were loaded yet — start with gentle planning.',
      },
      {
        taskId: null,
        goalId: null,
        title: 'Focused personal growth or reading session',
        durationMinutes: 35,
        category: 'custom',
        priority: 'Low',
        rationale: 'Reserved space for calm progress aligned with your schedule.',
      }
    );
  }

  const interleaved = [];
  let accumulatedWork = 0;
  let blockCount = 0;

  for (const item of candidates) {
    if (accumulatedWork + item.durationMinutes > maxWorkMinutes) break;
    interleaved.push(item);
    accumulatedWork += item.durationMinutes;
    blockCount += 1;

    if (blockCount % 2 === 0 && accumulatedWork + 15 <= maxWorkMinutes) {
      interleaved.push({
        taskId: null,
        goalId: null,
        title: 'Mindful Break & Reset',
        durationMinutes: 15,
        category: 'break',
        priority: 'Low',
        rationale: 'Short recovery pause to prevent overload and sustain focus.',
      });
      accumulatedWork += 15;
    }
  }

  const activities = resolveScheduleConflicts({
    activities: interleaved,
    commitments,
    startTime,
    endTime,
  });

  const prefNote = preferences.trim()
    ? ` Preference noted: "${preferences.trim().slice(0, 120)}".`
    : '';

  return {
    summary: `Balanced schedule built from ${pendingTasks.length} pending task(s) and ${activeGoals.length} active goal(s) within ${availableHours}h.${prefNote}`,
    activities,
    generationSource: 'deterministic',
  };
}

export async function generateDailyPlan({
  planDate,
  availableHours = 6,
  startTime = '09:00',
  endTime = '18:00',
  tasks = [],
  goals = [],
  commitments = [],
  preferences = '',
  forceDeterministic = false,
}) {
  const fallback = buildDeterministicDailyPlan({
    planDate,
    availableHours,
    startTime,
    endTime,
    tasks,
    goals,
    commitments,
    preferences,
  });

  if (forceDeterministic) {
    return { ...fallback, aiFallbackUsed: false };
  }

  const validTaskIds = new Set(tasks.map((t) => String(t.id)));
  const validGoalIds = new Set(goals.map((g) => String(g.id)));

  const systemInstruction = `You are the PGA AI Daily Planner.
Create a realistic, humane daily schedule strictly from the provided user data.
Rules:
- NEVER invent tasks, deadlines, or commitments that were not provided.
- Reserve all provided commitments verbatim in their time slots.
- Prioritise urgent deadlines and High-priority tasks/goals first, while keeping total work realistic within availableHours.
- Include brief mindful breaks (10-15 min) between focus blocks.
- Avoid overlapping slots and keep every slot inside [startTime, endTime].
- Return strict JSON: { "summary": string, "activities": [{ "taskId": string|null, "goalId": string|null, "title": string, "durationMinutes": number, "category": "task"|"goal"|"break"|"custom", "priority": "High"|"Medium"|"Low", "rationale": string }] }.`;

  const promptPayload = {
    planDate,
    availableHours,
    window: { startTime, endTime },
    preferences: preferences.slice(0, 400),
    commitments: commitments.slice(0, 10),
    pendingTasks: tasks
      .filter((t) => !t.completed)
      .slice(0, 15)
      .map((t) => ({ id: t.id, title: t.title, dueDate: t.dueDate || null })),
    activeGoals: goals
      .filter((g) => !g.completed)
      .slice(0, 8)
      .map((g) => ({
        id: g.id,
        title: g.title,
        priority: g.priority,
        progress: g.progress,
        deadline: g.deadline || null,
      })),
  };

  try {
    const { data } = await generateGeminiResponse({
      systemInstruction,
      prompt: JSON.stringify(promptPayload),
      expectJson: true,
      stageLabel: 'Daily Planner',
      maxOutputTokens: 1600,
      temperature: 0.4,
    });

    if (!data || !Array.isArray(data.activities) || data.activities.length === 0) {
      return {
        ...fallback,
        aiFallbackUsed: true,
        fallbackReason: 'AI returned an incomplete schedule; using deterministic schedule.',
      };
    }

    const sanitizedCandidates = data.activities.slice(0, 18).map((item, idx) => {
      const safeTaskId =
        item?.taskId && validTaskIds.has(String(item.taskId)) ? String(item.taskId) : null;
      const safeGoalId =
        !safeTaskId && item?.goalId && validGoalIds.has(String(item.goalId))
          ? String(item.goalId)
          : null;
      const rawCat = String(item?.category || '').toLowerCase();
      const category = ['task', 'goal', 'break', 'custom'].includes(rawCat)
        ? rawCat
        : safeTaskId
        ? 'task'
        : safeGoalId
        ? 'goal'
        : 'custom';
      const priority = ['High', 'Medium', 'Low'].includes(item?.priority)
        ? item.priority
        : 'Medium';

      // Match original user task/goal title cleanly when linked
      const matchedTask = safeTaskId
        ? tasks.find((t) => String(t.id) === safeTaskId)
        : null;
      const title = matchedTask
        ? matchedTask.title
        : String(item?.title || `Focus Block ${idx + 1}`).trim().slice(0, 140);

      return {
        taskId: safeTaskId,
        goalId: safeGoalId,
        title,
        durationMinutes: Math.max(10, Math.min(180, Number(item?.durationMinutes) || 35)),
        category,
        priority,
        rationale: String(item?.rationale || 'Scheduled cleanly around your priorities.')
          .trim()
          .slice(0, 220),
      };
    });

    const activities = resolveScheduleConflicts({
      activities: sanitizedCandidates,
      commitments,
      startTime,
      endTime,
    });

    if (activities.length === 0) {
      return {
        ...fallback,
        aiFallbackUsed: true,
        fallbackReason: 'Schedule constraints left no open AI slots; using deterministic schedule.',
      };
    }

    return {
      summary:
        typeof data.summary === 'string' && data.summary.trim()
          ? data.summary.trim().slice(0, 400)
          : fallback.summary,
      activities,
      generationSource: 'gemini',
      aiFallbackUsed: false,
    };
  } catch (err) {
    return {
      ...fallback,
      aiFallbackUsed: true,
      fallbackReason: err?.message || 'AI planner temporarily unavailable; used deterministic fallback.',
    };
  }
}
