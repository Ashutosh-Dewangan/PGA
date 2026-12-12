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

export function formatDurationLabel(minutes) {
  const mins = Number(minutes || 0);
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem ? `${h}h ${rem}m` : `${h}h`;
}

export function sortPlanItems(items = []) {
  return [...items].sort((a, b) => {
    const am = parseTimeToMinutes(a.startTime) ?? 0;
    const bm = parseTimeToMinutes(b.startTime) ?? 0;
    if (am !== bm) return am - bm;
    return Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0);
  });
}

export function findTimeSlotOverlaps(items = []) {
  const active = sortPlanItems(items.filter((item) => item.status !== 'skipped'));
  const overlaps = [];

  for (let i = 0; i < active.length - 1; i += 1) {
    const current = active[i];
    const next = active[i + 1];
    const cEnd = parseTimeToMinutes(current.endTime);
    const nStart = parseTimeToMinutes(next.startTime);
    if (cEnd !== null && nStart !== null && cEnd > nStart) {
      overlaps.push({
        firstId: current.id,
        secondId: next.id,
        firstTitle: current.title,
        secondTitle: next.title,
      });
    }
  }
  return overlaps;
}

export function computePlanSummary(plan) {
  const items = Array.isArray(plan?.items) ? plan.items : [];
  const total = items.length;
  const completed = items.filter((i) => i.status === 'completed').length;
  const skipped = items.filter((i) => i.status === 'skipped').length;
  const pending = items.filter((i) => i.status === 'pending').length;
  const actionable = Math.max(0, total - skipped);
  const completionPct = actionable > 0 ? Math.round((completed / actionable) * 100) : 0;
  const plannedMinutes = items
    .filter((i) => i.status !== 'skipped')
    .reduce((sum, i) => sum + Number(i.durationMinutes || 0), 0);

  return {
    total,
    completed,
    skipped,
    pending,
    actionable,
    completionPct,
    plannedMinutes,
    availableMinutes: Math.round(Number(plan?.availableHours || 4) * 60),
  };
}

/**
 * Reschedules pending activities sequentially into free time gaps inside [startTime, endTime]
 * while keeping completed items, skipped items, and fixed commitments intact.
 */
export function rescheduleIncompleteActivities({
  items = [],
  startTime = '09:00',
  endTime = '18:00',
  fromMinutes = null,
}) {
  const windowStart = Math.max(parseTimeToMinutes(startTime) ?? 9 * 60, fromMinutes ?? 0);
  const windowEnd = Math.max(windowStart + 30, parseTimeToMinutes(endTime) ?? 18 * 60);

  const locked = items.filter((item) => item.status !== 'pending');
  const pending = sortPlanItems(items.filter((item) => item.status === 'pending'));

  const occupied = locked
    .filter((item) => item.status === 'completed')
    .map((item) => ({
      s: parseTimeToMinutes(item.startTime) ?? windowStart,
      e: parseTimeToMinutes(item.endTime) ?? windowStart,
    }))
    .sort((a, b) => a.s - b.s);

  let cursor = windowStart;
  const updatedPending = [];

  for (const item of pending) {
    const duration = Math.max(10, Math.min(180, Number(item.durationMinutes) || 30));

    // Jump past completed blocks when necessary
    let placed = false;
    while (!placed) {
      const collision = occupied.find((o) => cursor < o.e && cursor + duration > o.s);
      if (!collision) {
        placed = true;
      } else {
        cursor = Math.max(cursor + 5, collision.e);
      }
      if (cursor >= windowEnd) break;
    }

    const slotStart = Math.min(cursor, Math.max(windowStart, windowEnd - 15));
    const slotEnd = Math.min(windowEnd, slotStart + duration);
    const actualDuration = Math.max(10, slotEnd - slotStart);

    updatedPending.push({
      ...item,
      startTime: minutesToTime(slotStart),
      endTime: minutesToTime(slotStart + actualDuration),
      durationMinutes: actualDuration,
    });

    cursor = slotStart + actualDuration + 5;
  }

  return sortPlanItems([...locked, ...updatedPending]).map((item, idx) => ({
    ...item,
    sortOrder: idx,
  }));
}

function makeTempId(prefix = 'plan-item') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

/**
 * Deterministic client-side schedule fallback used only if the AI backend
 * is offline/unreachable so planning stays reliable without inventing tasks.
 */
export function buildClientDeterministicFallbackPlan({
  planDate,
  availableHours = 4,
  startTime = '09:00',
  endTime = '18:00',
  tasks = [],
  goals = [],
  commitments = [],
  preferences = '',
}) {
  const windowStart = parseTimeToMinutes(startTime) ?? 9 * 60;
  const windowEnd = Math.max(windowStart + 30, parseTimeToMinutes(endTime) ?? 18 * 60);
  const budgetMinutes = Math.min(windowEnd - windowStart, Math.round(Number(availableHours || 4) * 60));

  const fixed = (commitments || [])
    .map((c) => {
      const s = parseTimeToMinutes(c.startTime);
      const e = parseTimeToMinutes(c.endTime);
      if (!c.title || s === null || e === null || e <= s) return null;
      return {
        id: makeTempId('commit'),
        taskId: null,
        goalId: null,
        title: c.title,
        startMin: Math.max(windowStart, s),
        endMin: Math.min(windowEnd, e),
        category: 'custom',
        priority: 'High',
        rationale: 'Reserved fixed commitment.',
        status: 'pending',
      };
    })
    .filter((c) => c && c.endMin > c.startMin)
    .sort((a, b) => a.startMin - b.startMin);

  const pendingTasks = [...(tasks || [])]
    .filter((t) => !t.done && t.text)
    .sort((a, b) => {
      const da = a.dueDate || '9999-99-99';
      const db = b.dueDate || '9999-99-99';
      return da.localeCompare(db);
    });

  const activeGoals = [...(goals || [])]
    .filter((g) => !g.completed && g.title)
    .sort((a, b) => {
      const rank = { High: 0, Medium: 1, Low: 2 };
      return (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1);
    });

  const blocks = [];
  let usedWork = 0;

  pendingTasks.slice(0, 5).forEach((task) => {
    if (usedWork + 40 > budgetMinutes) return;
    const isUrgent = Boolean(task.dueDate && task.dueDate <= planDate);
    blocks.push({
      id: makeTempId('task'),
      taskId: task.id,
      goalId: null,
      title: task.text,
      durationMinutes: isUrgent ? 50 : 40,
      category: 'task',
      priority: isUrgent ? 'High' : 'Medium',
      rationale: task.dueDate
        ? `Prioritised around deadline ${task.dueDate}.`
        : 'Selected from your pending task queue.',
      status: 'pending',
    });
    usedWork += isUrgent ? 50 : 40;
  });

  activeGoals.slice(0, 2).forEach((goal) => {
    if (usedWork + 35 > budgetMinutes) return;
    blocks.push({
      id: makeTempId('goal'),
      taskId: null,
      goalId: goal.id,
      title: `Goal Step: ${goal.title}`,
      durationMinutes: 35,
      category: 'goal',
      priority: goal.priority || 'Medium',
      rationale: `${goal.priority || 'Medium'}-priority goal currently at ${goal.progress || 0}%.`,
      status: 'pending',
    });
    usedWork += 35;
  });

  if (blocks.length === 0) {
    blocks.push({
      id: makeTempId('custom'),
      taskId: null,
      goalId: null,
      title: 'Top Priorities & Light Review',
      durationMinutes: Math.min(45, Math.max(25, Math.floor(budgetMinutes / 2))),
      category: 'custom',
      priority: 'Medium',
      rationale: 'No pending tasks found yet — starter block ready to customise.',
      status: 'pending',
    });
  }

  // Insert short mindful breaks cleanly
  const withBreaks = [];
  blocks.forEach((b, idx) => {
    withBreaks.push(b);
    if (idx === 0 || (idx > 0 && idx % 2 === 1 && idx < blocks.length - 1)) {
      withBreaks.push({
        id: makeTempId('break'),
        taskId: null,
        goalId: null,
        title: 'Mindful Break & Reset',
        durationMinutes: 10,
        category: 'break',
        priority: 'Low',
        rationale: 'Brief breather to sustain focus without fatigue.',
        status: 'pending',
      });
    }
  });

  const timeline = [];
  let cursor = windowStart;
  let fixedIdx = 0;

  withBreaks.forEach((block) => {
    while (fixedIdx < fixed.length && fixed[fixedIdx].endMin <= cursor) {
      timeline.push({
        ...fixed[fixedIdx],
        startTime: minutesToTime(fixed[fixedIdx].startMin),
        endTime: minutesToTime(fixed[fixedIdx].endMin),
        durationMinutes: fixed[fixedIdx].endMin - fixed[fixedIdx].startMin,
      });
      fixedIdx += 1;
    }

    if (fixedIdx < fixed.length && cursor + block.durationMinutes > fixed[fixedIdx].startMin) {
      timeline.push({
        ...fixed[fixedIdx],
        startTime: minutesToTime(fixed[fixedIdx].startMin),
        endTime: minutesToTime(fixed[fixedIdx].endMin),
        durationMinutes: fixed[fixedIdx].endMin - fixed[fixedIdx].startMin,
      });
      cursor = Math.max(cursor, fixed[fixedIdx].endMin + 5);
      fixedIdx += 1;
    }

    if (cursor + 10 <= windowEnd) {
      const endMin = Math.min(windowEnd, cursor + block.durationMinutes);
      timeline.push({
        ...block,
        startTime: minutesToTime(cursor),
        endTime: minutesToTime(endMin),
        durationMinutes: endMin - cursor,
      });
      cursor = endMin + 5;
    }
  });

  while (fixedIdx < fixed.length) {
    timeline.push({
      ...fixed[fixedIdx],
      startTime: minutesToTime(fixed[fixedIdx].startMin),
      endTime: minutesToTime(fixed[fixedIdx].endMin),
      durationMinutes: fixed[fixedIdx].endMin - fixed[fixedIdx].startMin,
    });
    fixedIdx += 1;
  }

  return {
    planDate,
    availableHours,
    startTime,
    endTime,
    commitments,
    preferences,
    summary: `Deterministic schedule for ${planDate} fitting ${timeline.length} balanced blocks inside ${startTime}–${endTime}.`,
    activities: sortPlanItems(timeline).map((item, idx) => ({ ...item, sortOrder: idx })),
    generationSource: 'deterministic',
    aiFallbackUsed: true,
    fallbackReason: 'Built using local deterministic scheduling fallback.',
  };
}
