/**
 * AI Companion Service Layer
 *
 * Connects frontend AI interfaces (Companion & Dashboard AIAssistantCard)
 * to the authenticated Express Gemini backend endpoint.
 */

const DEFAULT_API_BASE_URL = 'http://localhost:5000/api';
const AI_REQUEST_TIMEOUT_MS = 25000;
const MAX_HISTORY_SEND = 16;
const MAX_HISTORY_ITEM_CHARS = 2000;

function getCompanionChatEndpoint() {
  const base = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(
    /\/+$/,
    ''
  );
  return `${base}/companion/chat`;
}

export const AI_SERVICE_CONFIG = {
  USE_MOCK_AI: false,
  API_ENDPOINT: getCompanionChatEndpoint(),
};

export const AI_MODES = [
  {
    id: 'emotional',
    label: 'Emotional Support',
    shortLabel: 'Support',
    description:
      'A calm, non-judgmental space to unpack feelings, navigate stress, and slow down at your own pace.',
    accent: '#F6BCBA',
    starterPrompts: [
      'I feel overwhelmed with expectations today and need to pause.',
      'How do I calm down before an important exam or interview?',
      'I have a lot on my mind and just want to talk it through.',
      'Help me do a quick emotional check-in right now.',
    ],
  },
  {
    id: 'guidance',
    label: 'Personal Guidance',
    shortLabel: 'Guidance',
    description:
      'Thoughtful reflection prompts and structured clarity for decisions, habits, relationships, and career direction.',
    accent: '#C8A8E9',
    starterPrompts: [
      'I am torn between two career paths — help me clarify my priorities.',
      'How can I build a realistic evening routine that actually sticks?',
      'Help me reflect on what drained vs. energized me this week.',
      'How do I communicate boundaries kindly with family or teammates?',
    ],
  },
  {
    id: 'productivity',
    label: 'Productivity Assistant',
    shortLabel: 'Productivity',
    description:
      'Practical focus strategies, task breakdowns, time-blocking ideas, and gentle accountability without burnout.',
    accent: '#C3C7F4',
    starterPrompts: [
      'Break a large study or work project into 3 manageable steps.',
      'I keep procrastinating on a tough task — how can I start in 5 minutes?',
      'Help me plan a balanced 2-hour deep work block.',
      'Suggest a low-energy plan for days when my focus is low.',
    ],
  },
];

function formatHttpErrorMessage(status, serverMessage) {
  if (status === 400) {
    return serverMessage || 'Invalid request. Please check your message and try again.';
  }
  if (status === 401 || status === 403) {
    return 'Your session has expired or is unauthorized. Please sign in again.';
  }
  if (status === 413) {
    return 'Your request is too large. Try shortening your message and sending again.';
  }
  if (status === 429) {
    return (
      serverMessage ||
      'AI Companion is receiving too many requests right now. Please wait a moment and try again.'
    );
  }
  if (status === 503) {
    return (
      serverMessage ||
      'AI Companion is currently unavailable on the server. Please try again later.'
    );
  }
  if (status === 502 || status === 500) {
    return (
      serverMessage ||
      'The AI Companion provider encountered a temporary error. Please try again.'
    );
  }
  if (status === 504) {
    return 'The AI Companion took too long to respond. Please try again.';
  }
  return serverMessage || `Unable to reach AI Companion (HTTP ${status}).`;
}

function sanitizeHistoryPayload(history) {
  if (!Array.isArray(history)) return [];
  return history
    .slice(-MAX_HISTORY_SEND)
    .map((item) => ({
      sender: item?.sender === 'ai' ? 'ai' : 'user',
      text: (item?.text ?? item?.content ?? '')
        .trim()
        .slice(0, MAX_HISTORY_ITEM_CHARS),
    }))
    .filter((item) => item.text.length > 0);
}

function sanitizeContextPreferences(rawPrefs) {
  if (!rawPrefs || typeof rawPrefs !== 'object' || rawPrefs.enabled !== true) {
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

  const cats = rawPrefs.categories || {};
  return {
    enabled: true,
    categories: {
      tasks: cats.tasks === true,
      goals: cats.goals === true,
      moods: cats.moods === true,
      reflections: cats.reflections === true,
      journal: cats.journal === true,
    },
  };
}

/**
 * Public entry point used by both Dashboard AIAssistantCard and the AI Companion page.
 */
export async function sendCompanionMessage({
  message,
  mode = 'guidance',
  history = [],
  contextPreferences = null,
  accessToken,
  signal,
}) {
  const trimmedMessage = (message || '').trim();
  if (!trimmedMessage) {
    throw new Error('Please enter a message before sending.');
  }

  if (trimmedMessage.length > MAX_HISTORY_ITEM_CHARS) {
    throw new Error(
      `Message is too long (maximum ${MAX_HISTORY_ITEM_CHARS} characters).`
    );
  }

  if (!accessToken) {
    const authErr = new Error(
      'Your session has expired or is missing. Please sign in again.'
    );
    authErr.status = 401;
    throw authErr;
  }

  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, AI_REQUEST_TIMEOUT_MS);

  const handleExternalAbort = () => {
    controller.abort();
  };

  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      throw new DOMException('Aborted', 'AbortError');
    }
    signal.addEventListener('abort', handleExternalAbort, { once: true });
  }

  try {
    const response = await fetch(AI_SERVICE_CONFIG.API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        message: trimmedMessage,
        mode,
        history: sanitizeHistoryPayload(history),
        contextPreferences: sanitizeContextPreferences(contextPreferences),
      }),
      signal: controller.signal,
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const err = new Error(
        formatHttpErrorMessage(response.status, payload?.error)
      );
      err.status = response.status;
      throw err;
    }

    const replyText = (payload?.reply || '').trim();
    if (!replyText) {
      const emptyErr = new Error(
        'AI Companion returned an empty response. Please try again.'
      );
      emptyErr.status = 502;
      throw emptyErr;
    }

    return {
      text: replyText,
      mode: payload?.mode || mode,
      isMock: false,
      provider: payload?.provider || 'gemini',
      contextUsed: Array.isArray(payload?.contextUsed) ? payload.contextUsed : [],
    };
  } catch (err) {
    if (timedOut) {
      const timeoutErr = new Error(
        'The AI Companion took too long to respond. Please try again.',
        { cause: err }
      );
      timeoutErr.status = 504;
      throw timeoutErr;
    }

    if (err?.name === 'AbortError') {
      throw err;
    }

    if (err?.status) {
      throw err;
    }

    throw new Error(
      'Network error: Could not connect to the PGA AI server. Please check that the backend is running.',
      { cause: err }
    );
  } finally {
    clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', handleExternalAbort);
    }
  }
}
