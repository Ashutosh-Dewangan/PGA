/**
 * AI Companion Service Layer
 *
 * Clearly separates the frontend mock response system from future backend API integration.
 * Replace `USE_MOCK_AI` and implement `fetchBackendCompanionReply` when connecting to the backend.
 */

export const AI_SERVICE_CONFIG = {
  USE_MOCK_AI: true,
  API_ENDPOINT: '/api/companion/chat',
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

const MOCK_RESPONSES = {
  emotional: [
    {
      keywords: ['overwhelm', 'stress', 'anxious', 'pressure', 'expectation', 'tired', 'heavy'],
      reply:
        'It makes complete sense to feel weighed down when a lot is asking for your attention at once. You do not have to solve everything tonight. Try picking just one small thing that can wait until tomorrow, and take three slow breaths (inhale for 4 seconds, exhale for 6). What feels like the heaviest piece on your mind right now?',
    },
    {
      keywords: ['exam', 'interview', 'nervous', 'scared', 'fear', 'worry'],
      reply:
        'Pre-performance nerves usually mean you care about the outcome, not that you are unprepared. Before you review anything else, ground yourself: notice 5 things you can see and drop your shoulders away from your ears. Would it help to list the 2 core topics you feel steady on so your brain remembers what is already working?',
    },
    {
      keywords: ['lonely', 'alone', 'sad', 'down', 'low', 'cry'],
      reply:
        'Thank you for sharing that honestly. Carrying low days quietly can feel exhausting. Be gentle with yourself right now — even texting a trusted friend a simple "hey, how is your day going?" or stepping onto a balcony for fresh air can soften the heaviness. What is one small comfort that usually helps you feel a little steadier?',
    },
  ],
  guidance: [
    {
      keywords: ['career', 'job', 'path', 'choice', 'decision', 'confused', 'college'],
      reply:
        'When two paths both feel compelling or risky, clarity often comes from comparing daily reality rather than distant outcomes. Ask yourself: (1) Which option builds skills I want to carry into the next 2 years? (2) Which regret would bother me less? Which two criteria matter most to you in this decision?',
    },
    {
      keywords: ['routine', 'habit', 'evening', 'morning', 'sleep', 'consistent'],
      reply:
        'Routines stick best when they are tiny and anchored to something you already do. Instead of planning a 6-step ideal evening, try anchoring just one 10-minute wind-down ritual right after dinner (like putting your phone across the room and writing 2 lines in My Space). What is one habit you want to anchor first?',
    },
    {
      keywords: ['boundary', 'family', 'friend', 'say no', 'communicate', 'guilt'],
      reply:
        'Setting boundaries with people you care about can bring up guilt, especially when you want to stay respectful. A warm structure is: Appreciation + Clear Limit + Alternative (e.g., "I really value catching up with you; I need to wrap up my study block until 8 PM, can we talk right after?"). Want to draft a message for your situation?',
    },
  ],
  productivity: [
    {
      keywords: ['break', 'project', 'big', 'study', 'syllabus', 'assignment', 'steps'],
      reply:
        'Let us shrink that mountain into three clear steps:\n1. Define the "bare-minimum first draft" (just 20 minutes of rough outline).\n2. Gather only the 2 resources you need right now — close extra tabs.\n3. Run one 25-minute Focus Timer session with zero perfectionism.\nWhat is the specific project or topic you want to slice into Step 1?',
    },
    {
      keywords: ['procrastinat', 'start', 'stuck', 'lazy', 'focus', 'distract'],
      reply:
        'Procrastination is rarely laziness — it is usually friction or unclear next steps. Try the "5-minute permission rule": tell yourself you only need to open the file and work for 5 minutes, and you are allowed to stop after. Usually starting removes 80% of the resistance. What tiny 5-minute action could you take right now?',
    },
    {
      keywords: ['plan', 'block', 'schedule', 'time', 'today', 'low'],
      reply:
        'For a balanced 2-hour block: spend 50 minutes on your single highest-leverage task, take a 10-minute screen-free stretch/water break (you can use Take a Break!), then spend 45 minutes finishing or reviewing, leaving 15 minutes for wrap-up notes. What is your #1 priority for this block?',
    },
  ],
};

const FALLBACK_REPLIES = {
  emotional:
    'I hear you. Thank you for bringing that here. Sometimes simply naming what is going on takes a bit of pressure off. Would you like to explore what triggered this feeling today, or would a brief grounding pause help first?',
  guidance:
    'That is a meaningful question to sit with. When we zoom out slightly, separating what is in your control today from what is outside it often creates breathing room. What outcome would feel like a quiet win for you this week?',
  productivity:
    'Got it — let us keep this practical and calm. If you pick just one concrete action that takes under 20 minutes and moves things forward by 10%, what would that be? We can pair it with a 25-minute Focus Timer session whenever you are ready.',
};

function generateMockReply(message, modeId) {
  const lower = message.toLowerCase();
  const pool = MOCK_RESPONSES[modeId] || MOCK_RESPONSES.guidance;

  const matched = pool.find((entry) =>
    entry.keywords.some((kw) => lower.includes(kw))
  );

  if (matched) return matched.reply;
  return FALLBACK_REPLIES[modeId] || FALLBACK_REPLIES.guidance;
}

/**
 * Future Backend API adapter placeholder.
 * Kept cleanly separated so replacing mock AI only requires switching AI_SERVICE_CONFIG.USE_MOCK_AI.
 */
async function fetchBackendCompanionReply({ message, mode, history, signal }) {
  const response = await fetch(AI_SERVICE_CONFIG.API_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, mode, history }),
    signal,
  });

  if (!response.ok) {
    throw new Error(`Companion API error (${response.status})`);
  }

  const data = await response.json();
  return {
    text: data.reply,
    isMock: false,
    provider: 'backend-api',
  };
}

/**
 * Public entry point used by both Dashboard AIAssistantCard and the AI Companion page.
 */
export async function sendCompanionMessage({ message, mode = 'guidance', history = [], signal }) {
  if (!AI_SERVICE_CONFIG.USE_MOCK_AI) {
    return fetchBackendCompanionReply({ message, mode, history, signal });
  }

  // Simulated response latency for realistic typing indicator UX
  await new Promise((resolve, reject) => {
    const timeoutId = setTimeout(resolve, 650);
    if (signal) {
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timeoutId);
          reject(new DOMException('Aborted', 'AbortError'));
        },
        { once: true }
      );
    }
  });

  return {
    text: generateMockReply(message, mode),
    isMock: true,
    provider: 'mock-local-responses',
  };
}
