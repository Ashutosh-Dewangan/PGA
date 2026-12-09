import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  INITIAL_MOODS,
  INITIAL_JOURNAL,
  INITIAL_NOTES,
  INITIAL_REFLECTIONS,
  INITIAL_CONVERSATIONS,
} from '../data/seedData';
import { readStorage, writeStorage, STORAGE_KEYS } from '../utils/storage';
import { formatSupabaseError } from './tasksGoalsService';

const VALID_MODES = new Set(['emotional', 'guidance', 'productivity']);
const VALID_SENDERS = new Set(['user', 'ai']);

function requireClientAndUser(userId) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase client is not configured.');
  }
  if (!userId) {
    throw new Error('You must be signed in to access your personal data.');
  }
}

export { formatSupabaseError };

// ===========================================================================
// 1. JOURNAL (journal_entries)
// ===========================================================================

export function mapJournalFromDb(row) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    content: row.content,
    mood: row.mood || 'Calm',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isSampleOnlyJournal(localEntries) {
  if (!Array.isArray(localEntries) || localEntries.length === 0) return true;
  if (localEntries.length !== INITIAL_JOURNAL.length) return false;
  return localEntries.every((item) => {
    const sample = INITIAL_JOURNAL.find((s) => s.id === item.id);
    return (
      sample &&
      sample.title === item.title &&
      sample.content === item.content &&
      sample.mood === item.mood
    );
  });
}

async function migrateLocalJournalIfNeeded(userId, existingCloudRows) {
  const flagKey = `pga_migrated_journal_${userId}`;
  if (readStorage(flagKey, false) === true) return existingCloudRows;

  if (existingCloudRows.length > 0) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const localEntries = readStorage(STORAGE_KEYS.JOURNAL, null);
  if (!Array.isArray(localEntries) || isSampleOnlyJournal(localEntries)) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const rowsToInsert = localEntries
    .map((entry) => ({
      user_id: userId,
      title: (entry.title || '').trim(),
      content: (entry.content || '').trim(),
      mood: (entry.mood || 'Calm').trim() || 'Calm',
    }))
    .filter((r) => r.title.length > 0 && r.content.length > 0);

  if (rowsToInsert.length === 0) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const { data: inserted, error } = await supabase
    .from('journal_entries')
    .insert(rowsToInsert)
    .select('*');

  if (error) {
    // Do NOT mark complete so migration can safely retry on next fetch
    console.warn('Local journal migration failed:', error.message);
    return existingCloudRows;
  }

  writeStorage(flagKey, true);
  return inserted || existingCloudRows;
}

export async function fetchUserJournal(userId) {
  requireClientAndUser(userId);
  const { data, error } = await supabase
    .from('journal_entries')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) throw error;
  const rows = await migrateLocalJournalIfNeeded(userId, data || []);
  return rows.map(mapJournalFromDb);
}

export async function createJournalForUser(userId, { title, content, mood }) {
  requireClientAndUser(userId);
  const cleanTitle = (title || '').trim();
  const cleanContent = (content || '').trim();
  if (!cleanTitle) throw new Error('Journal title cannot be empty.');
  if (!cleanContent) throw new Error('Journal content cannot be empty.');

  const { data, error } = await supabase
    .from('journal_entries')
    .insert({
      user_id: userId,
      title: cleanTitle,
      content: cleanContent,
      mood: (mood || 'Calm').trim() || 'Calm',
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapJournalFromDb(data);
}

export async function updateJournalForUser(userId, entryId, updates) {
  requireClientAndUser(userId);
  const payload = {};
  if (updates.title !== undefined) {
    const t = updates.title.trim();
    if (!t) throw new Error('Journal title cannot be empty.');
    payload.title = t;
  }
  if (updates.content !== undefined) {
    const c = updates.content.trim();
    if (!c) throw new Error('Journal content cannot be empty.');
    payload.content = c;
  }
  if (updates.mood !== undefined) {
    payload.mood = (updates.mood || 'Calm').trim() || 'Calm';
  }

  const { data, error } = await supabase
    .from('journal_entries')
    .update(payload)
    .eq('id', entryId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return mapJournalFromDb(data);
}

export async function deleteJournalForUser(userId, entryId) {
  requireClientAndUser(userId);
  const { error } = await supabase
    .from('journal_entries')
    .delete()
    .eq('id', entryId)
    .eq('user_id', userId);

  if (error) throw error;
}

// ===========================================================================
// 2. NOTES (notes)
// ===========================================================================

export function mapNoteFromDb(row) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    content: row.content,
    category: row.category || 'Personal',
    pinned: Boolean(row.pinned),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isSampleOnlyNotes(localNotes) {
  if (!Array.isArray(localNotes) || localNotes.length === 0) return true;
  if (localNotes.length !== INITIAL_NOTES.length) return false;
  return localNotes.every((item) => {
    const sample = INITIAL_NOTES.find((s) => s.id === item.id);
    return (
      sample &&
      sample.title === item.title &&
      sample.content === item.content &&
      sample.category === item.category &&
      Boolean(sample.pinned) === Boolean(item.pinned)
    );
  });
}

async function migrateLocalNotesIfNeeded(userId, existingCloudRows) {
  const flagKey = `pga_migrated_notes_${userId}`;
  if (readStorage(flagKey, false) === true) return existingCloudRows;

  if (existingCloudRows.length > 0) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const localNotes = readStorage(STORAGE_KEYS.NOTES, null);
  if (!Array.isArray(localNotes) || isSampleOnlyNotes(localNotes)) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const rowsToInsert = localNotes
    .map((note) => ({
      user_id: userId,
      title: (note.title || '').trim(),
      content: (note.content || '').trim(),
      category: (note.category || 'Personal').trim() || 'Personal',
      pinned: Boolean(note.pinned),
    }))
    .filter((r) => r.title.length > 0 && r.content.length > 0);

  if (rowsToInsert.length === 0) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const { data: inserted, error } = await supabase
    .from('notes')
    .insert(rowsToInsert)
    .select('*');

  if (error) {
    console.warn('Local notes migration failed:', error.message);
    return existingCloudRows;
  }

  writeStorage(flagKey, true);
  return inserted || existingCloudRows;
}

export async function fetchUserNotes(userId) {
  requireClientAndUser(userId);
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .eq('user_id', userId)
    .order('pinned', { ascending: false })
    .order('updated_at', { ascending: false });

  if (error) throw error;
  const rows = await migrateLocalNotesIfNeeded(userId, data || []);
  return rows.map(mapNoteFromDb);
}

export async function createNoteForUser(userId, { title, content, category, pinned = false }) {
  requireClientAndUser(userId);
  const cleanTitle = (title || '').trim();
  const cleanContent = (content || '').trim();
  if (!cleanTitle) throw new Error('Note title cannot be empty.');
  if (!cleanContent) throw new Error('Note content cannot be empty.');

  const { data, error } = await supabase
    .from('notes')
    .insert({
      user_id: userId,
      title: cleanTitle,
      content: cleanContent,
      category: (category || 'Personal').trim() || 'Personal',
      pinned: Boolean(pinned),
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapNoteFromDb(data);
}

export async function updateNoteForUser(userId, noteId, updates) {
  requireClientAndUser(userId);
  const payload = {};
  if (updates.title !== undefined) {
    const t = updates.title.trim();
    if (!t) throw new Error('Note title cannot be empty.');
    payload.title = t;
  }
  if (updates.content !== undefined) {
    const c = updates.content.trim();
    if (!c) throw new Error('Note content cannot be empty.');
    payload.content = c;
  }
  if (updates.category !== undefined) {
    payload.category = (updates.category || 'Personal').trim() || 'Personal';
  }
  if (updates.pinned !== undefined) {
    payload.pinned = Boolean(updates.pinned);
  }

  const { data, error } = await supabase
    .from('notes')
    .update(payload)
    .eq('id', noteId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return mapNoteFromDb(data);
}

export async function deleteNoteForUser(userId, noteId) {
  requireClientAndUser(userId);
  const { error } = await supabase
    .from('notes')
    .delete()
    .eq('id', noteId)
    .eq('user_id', userId);

  if (error) throw error;
}

// ===========================================================================
// 3. MOOD TRACKING (mood_logs)
// ===========================================================================

export function mapMoodFromDb(row) {
  return {
    id: row.id,
    userId: row.user_id,
    date: row.log_date,
    mood: row.mood,
    score: Number(row.score),
    note: row.note || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isSampleOnlyMoods(localMoods) {
  if (!Array.isArray(localMoods) || localMoods.length === 0) return true;
  if (localMoods.length !== INITIAL_MOODS.length) return false;
  return localMoods.every((item) => {
    const sample = INITIAL_MOODS.find((s) => s.id === item.id);
    return (
      sample &&
      sample.mood === item.mood &&
      Number(sample.score) === Number(item.score) &&
      (sample.note || '') === (item.note || '')
    );
  });
}

async function migrateLocalMoodsIfNeeded(userId, existingCloudRows) {
  const flagKey = `pga_migrated_moods_${userId}`;
  if (readStorage(flagKey, false) === true) return existingCloudRows;

  if (existingCloudRows.length > 0) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const localMoods = readStorage(STORAGE_KEYS.MOODS, null);
  if (!Array.isArray(localMoods) || isSampleOnlyMoods(localMoods)) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const rowsToInsert = localMoods
    .map((m) => {
      const mood = (m.mood || '').trim();
      const score = Math.max(0, Math.min(100, Math.round(Number(m.score ?? 60))));
      return {
        user_id: userId,
        log_date: m.date || undefined,
        mood,
        score: Number.isFinite(score) ? score : 60,
        note: (m.note || '').trim(),
      };
    })
    .filter((r) => r.mood.length > 0);

  if (rowsToInsert.length === 0) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const { data: inserted, error } = await supabase
    .from('mood_logs')
    .insert(rowsToInsert)
    .select('*');

  if (error) {
    console.warn('Local mood logs migration failed:', error.message);
    return existingCloudRows;
  }

  writeStorage(flagKey, true);
  return inserted || existingCloudRows;
}

export async function fetchUserMoods(userId) {
  requireClientAndUser(userId);
  const { data, error } = await supabase
    .from('mood_logs')
    .select('*')
    .eq('user_id', userId)
    .order('log_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  const rows = await migrateLocalMoodsIfNeeded(userId, data || []);
  return rows.map(mapMoodFromDb);
}

export async function createMoodForUser(userId, { mood, score, note = '', date }) {
  requireClientAndUser(userId);
  const cleanMood = (mood || '').trim();
  if (!cleanMood) throw new Error('Mood selection is required.');
  const clampedScore = Math.max(0, Math.min(100, Math.round(Number(score ?? 60))));

  const { data, error } = await supabase
    .from('mood_logs')
    .insert({
      user_id: userId,
      log_date: date || undefined,
      mood: cleanMood,
      score: clampedScore,
      note: (note || '').trim(),
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapMoodFromDb(data);
}

export async function deleteMoodForUser(userId, moodId) {
  requireClientAndUser(userId);
  const { error } = await supabase
    .from('mood_logs')
    .delete()
    .eq('id', moodId)
    .eq('user_id', userId);

  if (error) throw error;
}

// ===========================================================================
// 4. DAILY REFLECTIONS (daily_reflections)
// ===========================================================================

export function mapReflectionFromDb(row) {
  return {
    id: row.id,
    userId: row.user_id,
    date: row.reflection_date,
    gratitude: row.gratitude || '',
    wentWell: row.went_well || '',
    couldImprove: row.could_improve || '',
    feelingToday: row.feeling_today || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isSampleOnlyReflections(localReflections) {
  if (!Array.isArray(localReflections) || localReflections.length === 0) return true;
  if (localReflections.length !== INITIAL_REFLECTIONS.length) return false;
  return localReflections.every((item) => {
    const sample = INITIAL_REFLECTIONS.find((s) => s.id === item.id);
    return (
      sample &&
      (sample.gratitude || '') === (item.gratitude || '') &&
      (sample.wentWell || '') === (item.wentWell || '') &&
      (sample.couldImprove || '') === (item.couldImprove || '') &&
      (sample.feelingToday || '') === (item.feelingToday || '')
    );
  });
}

async function migrateLocalReflectionsIfNeeded(userId, existingCloudRows) {
  const flagKey = `pga_migrated_reflections_${userId}`;
  if (readStorage(flagKey, false) === true) return existingCloudRows;

  if (existingCloudRows.length > 0) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const localReflections = readStorage(STORAGE_KEYS.REFLECTIONS, null);
  if (!Array.isArray(localReflections) || isSampleOnlyReflections(localReflections)) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  // Deduplicate by reflection_date in case local data had duplicates
  const byDate = new Map();
  for (const r of localReflections) {
    if (!r.date) continue;
    byDate.set(r.date, {
      user_id: userId,
      reflection_date: r.date,
      gratitude: (r.gratitude || '').trim(),
      went_well: (r.wentWell || '').trim(),
      could_improve: (r.couldImprove || '').trim(),
      feeling_today: (r.feelingToday || '').trim(),
    });
  }

  const rowsToUpsert = Array.from(byDate.values());
  if (rowsToUpsert.length === 0) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const { data: inserted, error } = await supabase
    .from('daily_reflections')
    .upsert(rowsToUpsert, { onConflict: 'user_id,reflection_date' })
    .select('*');

  if (error) {
    console.warn('Local reflections migration failed:', error.message);
    return existingCloudRows;
  }

  writeStorage(flagKey, true);
  return inserted || existingCloudRows;
}

export async function fetchUserReflections(userId) {
  requireClientAndUser(userId);
  const { data, error } = await supabase
    .from('daily_reflections')
    .select('*')
    .eq('user_id', userId)
    .order('reflection_date', { ascending: false });

  if (error) throw error;
  const rows = await migrateLocalReflectionsIfNeeded(userId, data || []);
  return rows.map(mapReflectionFromDb);
}

export async function upsertReflectionForUser(
  userId,
  { date, gratitude = '', wentWell = '', couldImprove = '', feelingToday = '' }
) {
  requireClientAndUser(userId);
  if (!date) throw new Error('Reflection date is required.');

  const { data, error } = await supabase
    .from('daily_reflections')
    .upsert(
      {
        user_id: userId,
        reflection_date: date,
        gratitude: gratitude.trim(),
        went_well: wentWell.trim(),
        could_improve: couldImprove.trim(),
        feeling_today: feelingToday.trim(),
      },
      { onConflict: 'user_id,reflection_date' }
    )
    .select('*')
    .single();

  if (error) throw error;
  return mapReflectionFromDb(data);
}

// ===========================================================================
// 5. AI COMPANION (chat_conversations & chat_messages)
// ===========================================================================

export function mapMessageFromDb(row) {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    userId: row.user_id,
    sender: row.sender,
    text: row.content,
    timestamp: row.created_at,
    isMock: Boolean(row.is_mock),
  };
}

export function mapConversationFromDb(row, messages = []) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    mode: VALID_MODES.has(row.mode) ? row.mode : 'guidance',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    messages,
  };
}

function isSampleOnlyConversations(localConvs) {
  if (!Array.isArray(localConvs) || localConvs.length === 0) return true;
  if (localConvs.length !== INITIAL_CONVERSATIONS.length) return false;
  const sample = INITIAL_CONVERSATIONS[0];
  const item = localConvs[0];
  return (
    item.id === sample.id &&
    item.title === sample.title &&
    item.mode === sample.mode &&
    Array.isArray(item.messages) &&
    item.messages.length === sample.messages.length &&
    item.messages[0]?.text === sample.messages[0]?.text
  );
}

async function migrateLocalConversationsIfNeeded(userId, existingCloudConvs) {
  const flagKey = `pga_migrated_conversations_${userId}`;
  const migratedMapKey = `pga_migrated_conv_map_${userId}`;

  if (readStorage(flagKey, false) === true) return existingCloudConvs;

  if (existingCloudConvs.length > 0) {
    writeStorage(flagKey, true);
    return existingCloudConvs;
  }

  const localConvs = readStorage(STORAGE_KEYS.CONVERSATIONS, null);
  if (!Array.isArray(localConvs) || isSampleOnlyConversations(localConvs)) {
    writeStorage(flagKey, true);
    return existingCloudConvs;
  }

  // Track already-migrated local conv IDs to prevent duplicates on partial retry
  const migratedMap = readStorage(migratedMapKey, {});
  const createdConvs = [];

  for (const conv of localConvs) {
    const localId = conv.id || `${conv.title}-${conv.createdAt}`;
    if (migratedMap[localId]) continue;

    const mode = VALID_MODES.has(conv.mode) ? conv.mode : 'guidance';
    const title = (conv.title || 'Conversation').trim() || 'Conversation';

    const { data: insertedConv, error: convErr } = await supabase
      .from('chat_conversations')
      .insert({
        user_id: userId,
        title,
        mode,
      })
      .select('*')
      .single();

    if (convErr || !insertedConv) {
      console.warn('Conversation migration halted cleanly:', convErr?.message);
      return createdConvs;
    }

    const msgRows = (Array.isArray(conv.messages) ? conv.messages : [])
      .map((m) => ({
        conversation_id: insertedConv.id,
        user_id: userId,
        sender: VALID_SENDERS.has(m.sender) ? m.sender : 'user',
        content: (m.text || m.content || '').trim(),
        is_mock: Boolean(m.isMock),
      }))
      .filter((m) => m.content.length > 0);

    let insertedMsgs = [];
    if (msgRows.length > 0) {
      const { data: msgData, error: msgErr } = await supabase
        .from('chat_messages')
        .insert(msgRows)
        .select('*');

      if (msgErr) {
        console.warn('Conversation messages migration failed:', msgErr.message);
        // Mark this conversation's parent ID so it isn't duplicated; return without setting complete flag
        migratedMap[localId] = insertedConv.id;
        writeStorage(migratedMapKey, migratedMap);
        createdConvs.push(mapConversationFromDb(insertedConv, []));
        return createdConvs;
      }
      insertedMsgs = (msgData || []).map(mapMessageFromDb);
    }

    migratedMap[localId] = insertedConv.id;
    writeStorage(migratedMapKey, migratedMap);
    createdConvs.push(mapConversationFromDb(insertedConv, insertedMsgs));
  }

  writeStorage(flagKey, true);
  return createdConvs;
}

export async function fetchUserConversations(userId) {
  requireClientAndUser(userId);

  const { data: convRows, error: convError } = await supabase
    .from('chat_conversations')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (convError) throw convError;

  if (!convRows || convRows.length === 0) {
    const migrated = await migrateLocalConversationsIfNeeded(userId, []);
    return migrated;
  }

  // Mark migration complete if cloud already has conversations
  const flagKey = `pga_migrated_conversations_${userId}`;
  if (readStorage(flagKey, false) !== true) {
    writeStorage(flagKey, true);
  }

  const convIds = convRows.map((c) => c.id);
  const { data: msgRows, error: msgError } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('user_id', userId)
    .in('conversation_id', convIds)
    .order('created_at', { ascending: true });

  if (msgError) throw msgError;

  const grouped = new Map();
  for (const row of msgRows || []) {
    if (!grouped.has(row.conversation_id)) {
      grouped.set(row.conversation_id, []);
    }
    grouped.get(row.conversation_id).push(mapMessageFromDb(row));
  }

  return convRows.map((c) => mapConversationFromDb(c, grouped.get(c.id) || []));
}

export async function createConversationForUser(
  userId,
  { title = 'New Conversation', mode = 'guidance', initialAiText = '' } = {}
) {
  requireClientAndUser(userId);
  const cleanMode = VALID_MODES.has(mode) ? mode : 'guidance';
  const cleanTitle = (title || 'New Conversation').trim() || 'New Conversation';

  const { data: convRow, error: convErr } = await supabase
    .from('chat_conversations')
    .insert({
      user_id: userId,
      title: cleanTitle,
      mode: cleanMode,
    })
    .select('*')
    .single();

  if (convErr) throw convErr;

  const messages = [];
  if (initialAiText && initialAiText.trim()) {
    const { data: msgRow, error: msgErr } = await supabase
      .from('chat_messages')
      .insert({
        conversation_id: convRow.id,
        user_id: userId,
        sender: 'ai',
        content: initialAiText.trim(),
        is_mock: true,
      })
      .select('*')
      .single();

    if (msgErr) throw msgErr;
    messages.push(mapMessageFromDb(msgRow));
  }

  return mapConversationFromDb(convRow, messages);
}

export async function updateConversationForUser(userId, conversationId, updates) {
  requireClientAndUser(userId);
  const payload = {};
  if (updates.title !== undefined) {
    const t = updates.title.trim();
    if (t) payload.title = t;
  }
  if (updates.mode !== undefined) {
    payload.mode = VALID_MODES.has(updates.mode) ? updates.mode : 'guidance';
  }

  const { data, error } = await supabase
    .from('chat_conversations')
    .update(payload)
    .eq('id', conversationId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteConversationForUser(userId, conversationId) {
  requireClientAndUser(userId);
  const { error } = await supabase
    .from('chat_conversations')
    .delete()
    .eq('id', conversationId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function appendChatMessageForUser(
  userId,
  conversationId,
  { sender, text, isMock = false }
) {
  requireClientAndUser(userId);
  const cleanContent = (text || '').trim();
  if (!cleanContent) throw new Error('Message cannot be empty.');
  const cleanSender = VALID_SENDERS.has(sender) ? sender : 'user';

  // Verify parent conversation ownership before inserting message (matches RLS)
  const { data: parentConv, error: parentErr } = await supabase
    .from('chat_conversations')
    .select('id, user_id')
    .eq('id', conversationId)
    .eq('user_id', userId)
    .maybeSingle();

  if (parentErr) throw parentErr;
  if (!parentConv) {
    throw new Error('Conversation not found or access denied.');
  }

  const { data: msgRow, error: msgErr } = await supabase
    .from('chat_messages')
    .insert({
      conversation_id: conversationId,
      user_id: userId,
      sender: cleanSender,
      content: cleanContent,
      is_mock: Boolean(isMock),
    })
    .select('*')
    .single();

  if (msgErr) throw msgErr;

  // Touch parent conversation updated_at so recent chats stay sorted accurately
  await supabase
    .from('chat_conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', conversationId)
    .eq('user_id', userId);

  return mapMessageFromDb(msgRow);
}

// ===========================================================================
// 6. LEARNING PROGRESS (learning_progress)
// ===========================================================================

function mapLearningRowsToState(rows) {
  const bookmarks = [];
  const completed = [];
  for (const row of rows || []) {
    if (row.bookmarked) bookmarks.push(row.article_id);
    if (row.completed) completed.push(row.article_id);
  }
  return { bookmarks, completed };
}

function isSampleOnlyLearning(localLearning) {
  if (!localLearning || typeof localLearning !== 'object') return true;
  const b = Array.isArray(localLearning.bookmarks) ? localLearning.bookmarks : [];
  const c = Array.isArray(localLearning.completed) ? localLearning.completed : [];
  if (b.length === 0 && c.length === 0) return true;
  return (
    b.length === 1 &&
    b[0] === 'art-1' &&
    c.length === 1 &&
    c[0] === 'art-2'
  );
}

async function migrateLocalLearningIfNeeded(userId, existingCloudRows) {
  const flagKey = `pga_migrated_learning_${userId}`;
  if (readStorage(flagKey, false) === true) return existingCloudRows;

  if (existingCloudRows.length > 0) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const localLearning = readStorage(STORAGE_KEYS.LEARNING, null);
  if (isSampleOnlyLearning(localLearning)) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const bookmarks = new Set(
    Array.isArray(localLearning.bookmarks) ? localLearning.bookmarks : []
  );
  const completed = new Set(
    Array.isArray(localLearning.completed) ? localLearning.completed : []
  );
  const allIds = new Set([...bookmarks, ...completed]);

  const rowsToUpsert = Array.from(allIds)
    .filter((id) => typeof id === 'string' && id.trim().length > 0)
    .map((articleId) => {
      const isDone = completed.has(articleId);
      return {
        user_id: userId,
        article_id: articleId.trim(),
        bookmarked: bookmarks.has(articleId),
        completed: isDone,
        completed_at: isDone ? new Date().toISOString() : null,
      };
    });

  if (rowsToUpsert.length === 0) {
    writeStorage(flagKey, true);
    return existingCloudRows;
  }

  const { data: inserted, error } = await supabase
    .from('learning_progress')
    .upsert(rowsToUpsert, { onConflict: 'user_id,article_id' })
    .select('*');

  if (error) {
    console.warn('Local learning progress migration failed:', error.message);
    return existingCloudRows;
  }

  writeStorage(flagKey, true);
  return inserted || existingCloudRows;
}

export async function fetchUserLearning(userId) {
  requireClientAndUser(userId);
  const { data, error } = await supabase
    .from('learning_progress')
    .select('*')
    .eq('user_id', userId);

  if (error) throw error;
  const rows = await migrateLocalLearningIfNeeded(userId, data || []);
  return mapLearningRowsToState(rows);
}

export async function upsertLearningProgressForUser(
  userId,
  articleId,
  { bookmarked, completed }
) {
  requireClientAndUser(userId);
  const cleanId = (articleId || '').trim();
  if (!cleanId) throw new Error('Article ID is required.');

  const isCompleted = Boolean(completed);
  const { data, error } = await supabase
    .from('learning_progress')
    .upsert(
      {
        user_id: userId,
        article_id: cleanId,
        bookmarked: Boolean(bookmarked),
        completed: isCompleted,
        completed_at: isCompleted ? new Date().toISOString() : null,
      },
      { onConflict: 'user_id,article_id' }
    )
    .select('*')
    .single();

  if (error) throw error;
  return data;
}
