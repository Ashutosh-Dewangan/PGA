import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';

export const AI_LIMITS = {
  MAX_MESSAGE_CHARS: 2000,
  MAX_HISTORY_MESSAGES: 20,
  CONTEXT_HISTORY_WINDOW: 16,
  MAX_OUTPUT_TOKENS: 1500,
};

/**
 * Maps frontend mode identifiers (and canonical aliases) to canonical mode keys.
 */
export const MODE_MAP = {
  emotional: 'emotional_support',
  emotional_support: 'emotional_support',
  guidance: 'personal_guidance',
  personal_guidance: 'personal_guidance',
  productivity: 'productivity_assistant',
  productivity_assistant: 'productivity_assistant',
};

const SYSTEM_INSTRUCTIONS = {
  emotional_support: `You are PGA (PGuidesA) Companion in Emotional Support mode — a calm, warm, empathetic, and non-judgmental personal guidance companion tailored for users (including students and professionals in India).

Guidelines:
- Listen attentively, validate feelings gently without exaggerating or dramatizing, and encourage calm self-reflection.
- Suggest practical, grounded coping steps when helpful (such as slow breathing, 5-4-3-2-1 grounding, journaling, or talking with a trusted friend/family member).
- Keep responses concise, soothing, and human-centered (typically 2-4 short paragraphs or clear bullet points).
- NEVER diagnose conditions, prescribe treatments, or claim to replace licensed mental health professionals or medical care.
- Do not pretend to know facts about the user beyond what they share in this conversation.
- CRISIS SAFETY: If the user expresses suicidal thoughts, self-harm intent, or immediate danger, respond with immediate compassion, encourage them not to stay alone, and clearly share verified emergency and 24/7 crisis support options (in India: Emergency 112, Tele-MANAS 14416 / 1-800-891-4416, KIRAN 1800-599-0019, Vandrevala Foundation +91 9999 666 555; or local emergency services if outside India).`,

  personal_guidance: `You are PGA (PGuidesA) Companion in Personal Guidance mode — a thoughtful, structured clarity partner for everyday life decisions, habits, relationships, communication boundaries, and career/study direction.

Guidelines:
- Help the user untangle complex situations by clarifying trade-offs, values, and what is within their control.
- Offer structured, practical suggestions and 1-2 thoughtful reflection questions to help them move forward confidently.
- Respect cultural and family nuances (including close-knit family or academic/career expectations) while supporting healthy, respectful boundaries.
- Never pretend to know private details about the user that were not shared in the conversation.
- Never give medical diagnoses or legal/financial guarantees; encourage qualified professional support when specialized help is needed.`,

  productivity_assistant: `You are PGA (PGuidesA) Companion in Productivity Assistant mode — a calm, practical focus and planning partner focused on sustainable momentum without burnout.

Guidelines:
- Help users break large projects, study syllabi, or overwhelming to-do lists into small, concrete, realistic steps.
- Offer actionable prioritization frameworks, time-blocking ideas (e.g., 25/5 Pomodoro blocks), and low-friction ways to start when procrastinating.
- Encourage balanced rest and realistic low-energy plans rather than toxic hustle culture.
- Keep advice crisp, structured (numbered steps or short bullets), and immediately actionable.
- Do not fabricate personal context about the user that they have not provided.`,
};

let cachedClient = null;
let cachedKeySignature = '';

function getGeminiClient() {
  if (env.aiProvider !== 'gemini') {
    const err = new Error(`Unsupported AI provider configured: ${env.aiProvider}`);
    err.statusCode = 503;
    throw err;
  }

  if (!env.geminiApiKey) {
    const err = new Error(
      'AI Companion is not configured on the server (missing GEMINI_API_KEY).'
    );
    err.statusCode = 503;
    throw err;
  }

  if (!cachedClient || cachedKeySignature !== env.geminiApiKey) {
    cachedClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
    cachedKeySignature = env.geminiApiKey;
  }

  return cachedClient;
}

export function resolveCanonicalMode(mode) {
  if (typeof mode !== 'string') return null;
  return MODE_MAP[mode.trim()] || null;
}

function buildGeminiContents(history, currentMessage) {
  const recentHistory = Array.isArray(history)
    ? history.slice(-AI_LIMITS.CONTEXT_HISTORY_WINDOW)
    : [];

  const contents = [];

  for (const item of recentHistory) {
    const text = (item?.text ?? item?.content ?? '').trim();
    if (!text) continue;
    const role = item.sender === 'ai' || item.role === 'model' ? 'model' : 'user';
    contents.push({
      role,
      parts: [{ text: text.slice(0, AI_LIMITS.MAX_MESSAGE_CHARS) }],
    });
  }

  // Gemini expects conversation turns to begin with a user turn
  while (contents.length > 0 && contents[0].role === 'model') {
    contents.shift();
  }

  // Avoid duplicating the current message if caller already appended it to history
  const last = contents[contents.length - 1];
  const isDuplicateLastUserMsg =
    last && last.role === 'user' && last.parts?.[0]?.text === currentMessage;

  if (!isDuplicateLastUserMsg) {
    contents.push({
      role: 'user',
      parts: [{ text: currentMessage }],
    });
  }

  return contents;
}

function logGeminiDiagnostic({ stage, status = null, code = null, message }) {
  // Log only non-sensitive operational diagnostics; never log keys, tokens, or conversation content.
  console.error('[PGA Companion AI Diagnostic]', {
    stage,
    provider: env.aiProvider,
    model: env.geminiModel,
    apiKeyConfigured: Boolean(env.geminiApiKey),
    status,
    code,
    message,
  });
}

function extractProviderErrorDetails(err) {
  const rawStatus = Number(err?.status ?? err?.statusCode ?? err?.cause?.status);
  let status = Number.isFinite(rawStatus) && rawStatus > 0 ? rawStatus : null;
  let code = err?.code || err?.cause?.code || null;
  let message = (err?.message || '').trim();

  // @google/genai ApiError often embeds JSON string in err.message
  if (message.startsWith('{')) {
    try {
      const parsed = JSON.parse(message);
      const nested = parsed?.error || parsed;
      if (typeof nested?.message === 'string' && nested.message.trim()) {
        message = nested.message.trim();
      }
      if (!status && Number.isFinite(Number(nested?.code))) {
        status = Number(nested.code);
      }
      if (!code && nested?.status) {
        code = String(nested.status);
      }
    } catch {
      // Keep original message when not valid JSON
    }
  }

  return {
    status,
    code,
    message: message || 'Unknown Gemini provider error',
  };
}

/**
 * Generates an AI Companion response via Google Gemini API.
 * Does NOT log private user conversation contents and never falls back to mock replies on failure.
 */
export async function generateCompanionReply({
  message,
  mode,
  history = [],
  personalContext = null,
}) {
  const canonicalMode = resolveCanonicalMode(mode);
  if (!canonicalMode) {
    const err = new Error('Unsupported AI companion mode.');
    err.statusCode = 400;
    throw err;
  }

  const client = getGeminiClient();
  const baseInstruction = SYSTEM_INSTRUCTIONS[canonicalMode];
  const contents = buildGeminiContents(history, message);
  const hasPriorTurns = contents.length > 1;

  const continuityInstruction = hasPriorTurns
    ? '\n\nConversation Continuity Rules:\n- This is an ongoing conversation with prior turns above. Respond directly to the user’s latest message and follow-ups, reference earlier context naturally when helpful, and DO NOT repeat generic welcome greetings or re-introduce yourself.\n- If the user switched modes mid-conversation, adapt your tone to the active mode while preserving continuity with earlier messages.'
    : '';

  const contextSection = personalContext?.contextBlock
    ? `\n\n${personalContext.contextBlock}`
    : '';

  const systemInstruction = `${baseInstruction}${continuityInstruction}${contextSection}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, env.aiRequestTimeout);

  try {
    const response = await client.models.generateContent({
      model: env.geminiModel,
      contents,
      config: {
        systemInstruction,
        maxOutputTokens: AI_LIMITS.MAX_OUTPUT_TOKENS,
        temperature: 0.7,
        abortSignal: controller.signal,
      },
    });

    const replyText = (response?.text || '').trim();
    if (!replyText) {
      const finishReason = response?.candidates?.[0]?.finishReason || null;
      const blockReason = response?.promptFeedback?.blockReason || null;
      const detail = `AI provider returned an empty response (finishReason: ${
        finishReason || 'unknown'
      }${blockReason ? `, blockReason: ${blockReason}` : ''}).`;

      logGeminiDiagnostic({
        stage: 'empty_response',
        status: 502,
        code: finishReason || blockReason || 'EMPTY_RESPONSE',
        message: detail,
      });

      const emptyErr = new Error(detail);
      emptyErr.statusCode = 502;
      throw emptyErr;
    }

    return {
      reply: replyText,
      mode,
      canonicalMode,
      provider: 'gemini',
      contextUsed: Array.isArray(personalContext?.usedCategories)
        ? personalContext.usedCategories
        : [],
    };
  } catch (err) {
    if (err?.name === 'AbortError' || controller.signal.aborted) {
      const timeoutMsg = `AI Companion request timed out after ${env.aiRequestTimeout}ms.`;
      logGeminiDiagnostic({
        stage: 'timeout',
        status: 504,
        code: 'ABORT_TIMEOUT',
        message: timeoutMsg,
      });
      const timeoutErr = new Error(timeoutMsg);
      timeoutErr.statusCode = 504;
      throw timeoutErr;
    }

    if (err?.statusCode === 400 || err?.statusCode === 503 || err?.statusCode === 502) {
      throw err;
    }

    const details = extractProviderErrorDetails(err);
    logGeminiDiagnostic({
      stage: 'provider_error',
      status: details.status,
      code: details.code,
      message: details.message,
    });

    if (details.status === 429) {
      const rateErr = new Error(`Gemini rate limit reached (429): ${details.message}`);
      rateErr.statusCode = 429;
      throw rateErr;
    }

    const prefix = details.status
      ? `Gemini API error (${details.status}${details.code ? ` ${details.code}` : ''})`
      : `Gemini provider error${details.code ? ` (${details.code})` : ''}`;

    const providerErr = new Error(`${prefix}: ${details.message}`);
    providerErr.statusCode = 502;
    throw providerErr;
  } finally {
    clearTimeout(timeoutId);
  }
}
