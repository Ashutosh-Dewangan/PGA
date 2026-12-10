import {
  AI_LIMITS,
  resolveCanonicalMode,
  generateCompanionReply,
} from '../services/companionAiService.js';
import {
  CONTEXT_CATEGORY_KEYS,
  normalizeContextPreferences,
  fetchSelectiveCompanionContext,
} from '../services/companionContextService.js';

const VALID_HISTORY_SENDERS = new Set(['user', 'ai', 'model']);
const VALID_CATEGORY_SET = new Set(CONTEXT_CATEGORY_KEYS);

function validateContextPreferences(rawPrefs) {
  if (rawPrefs === undefined || rawPrefs === null) {
    return null;
  }

  if (typeof rawPrefs !== 'object' || Array.isArray(rawPrefs)) {
    return 'contextPreferences must be an object.';
  }

  if (rawPrefs.enabled !== undefined && typeof rawPrefs.enabled !== 'boolean') {
    return 'contextPreferences.enabled must be a boolean.';
  }

  if (rawPrefs.categories !== undefined && rawPrefs.categories !== null) {
    if (typeof rawPrefs.categories !== 'object' || Array.isArray(rawPrefs.categories)) {
      return 'contextPreferences.categories must be an object.';
    }

    for (const [key, val] of Object.entries(rawPrefs.categories)) {
      if (!VALID_CATEGORY_SET.has(key)) {
        return `Unsupported context category: ${key}.`;
      }
      if (typeof val !== 'boolean') {
        return `contextPreferences.categories.${key} must be a boolean.`;
      }
    }
  }

  return null;
}

function validateChatRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Request body must be a JSON object.';
  }

  const { message, mode = 'guidance', contextPreferences } = body;

  if (typeof message !== 'string' || message.trim().length === 0) {
    return 'message must be a non-empty string.';
  }

  if (message.trim().length > AI_LIMITS.MAX_MESSAGE_CHARS) {
    return `message must not exceed ${AI_LIMITS.MAX_MESSAGE_CHARS} characters.`;
  }

  if (!resolveCanonicalMode(mode)) {
    return 'Unsupported mode. Allowed values: emotional (emotional_support), guidance (personal_guidance), productivity (productivity_assistant).';
  }

  const contextError = validateContextPreferences(contextPreferences);
  if (contextError) {
    return contextError;
  }

  return null;
}

/**
 * Safely normalizes conversation history without rejecting long older messages:
 * - Handles missing or malformed history/entries gracefully
 * - Preserves roles and chronological order
 * - Truncates individual history messages to MAX_MESSAGE_CHARS (2000)
 * - Retains only the latest CONTEXT_HISTORY_WINDOW (16) messages
 */
function normalizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) {
    return [];
  }

  const normalized = [];

  for (const item of rawHistory) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      continue;
    }

    const sender = item.sender ?? item.role;
    if (typeof sender !== 'string' || !VALID_HISTORY_SENDERS.has(sender)) {
      continue;
    }

    const rawText = item.text ?? item.content;
    if (typeof rawText !== 'string') {
      continue;
    }

    const trimmed = rawText.trim();
    if (!trimmed) {
      continue;
    }

    normalized.push({
      sender: sender === 'model' ? 'ai' : sender,
      text: trimmed.slice(0, AI_LIMITS.MAX_MESSAGE_CHARS),
    });
  }

  return normalized.slice(-AI_LIMITS.CONTEXT_HISTORY_WINDOW);
}

export async function postCompanionChat(req, res, next) {
  try {
    const validationError = validateChatRequest(req.body);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const cleanMessage = req.body.message.trim();
    const mode = (req.body.mode || 'guidance').trim();
    const canonicalMode = resolveCanonicalMode(mode);
    const history = normalizeHistory(req.body.history);
    const normalizedPrefs = normalizeContextPreferences(req.body.contextPreferences);

    // Strictly derive identity from verified Supabase JWT (never trust body user_id)
    const personalContext = await fetchSelectiveCompanionContext({
      supabase: req.supabase,
      userId: req.user?.id,
      canonicalMode,
      contextPreferences: normalizedPrefs,
    });

    const result = await generateCompanionReply({
      message: cleanMessage,
      mode,
      history,
      personalContext,
    });

    return res.status(200).json({
      reply: result.reply,
      mode: result.mode,
      provider: result.provider,
      contextUsed: result.contextUsed,
    });
  } catch (err) {
    return next(err);
  }
}
