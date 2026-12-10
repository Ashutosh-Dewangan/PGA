import { CURATED_PLAYLISTS, getPlaylistsByCategory } from '../data/playlists';

export const RECOMMENDATION_MOODS = [
  { id: 'stressed', label: 'Stressed / Anxious' },
  { id: 'sad', label: 'Sad / Low' },
  { id: 'tired', label: 'Tired / Drained' },
  { id: 'calm', label: 'Calm / Balanced' },
  { id: 'energetic', label: 'Energetic / Motivated' },
  { id: 'happy', label: 'Happy / Grateful' },
];

export const RECOMMENDATION_ACTIVITIES = [
  { id: 'studying', label: 'Studying / Working' },
  { id: 'resting', label: 'Sleeping / Resting' },
  { id: 'breathing', label: 'Breathing / Taking a Break' },
  { id: 'journaling', label: 'Journaling / Reflecting' },
  { id: 'moving', label: 'Exercising / Moving' },
];

export const RECOMMENDATION_INTENTIONS = [
  { id: '', label: 'Auto (Based on mood & activity)' },
  { id: 'unwind', label: 'Calm down & unwind' },
  { id: 'focus', label: 'Lock into steady focus' },
  { id: 'uplift', label: 'Gently lift my mood' },
  { id: 'sleep', label: 'Prepare for sleep & rest' },
  { id: 'energize', label: 'Build physical momentum' },
];

const INTENTION_CATEGORY_MAP = {
  unwind: 'Calm Your Mind',
  focus: 'Deep Focus',
  uplift: 'Boost Your Mood',
  sleep: 'Sleep & Relax',
  energize: 'Get Energised',
};

const ACTIVITY_RULES = {
  studying: {
    category: 'Deep Focus',
    reason: 'Matched to Deep Focus for distraction-free studying or work.',
  },
  resting: {
    category: 'Sleep & Relax',
    reason: 'Matched to Sleep & Relax to help your body and mind wind down.',
  },
  breathing: {
    category: 'Calm Your Mind',
    reason: 'Matched to Calm Your Mind to pace your breathing break.',
  },
  journaling: {
    category: 'Calm Your Mind',
    reason: 'Matched to Calm Your Mind for quiet, unhurried reflection.',
  },
  moving: {
    category: 'Get Energised',
    reason: 'Matched to Get Energised to support active movement.',
  },
};

const MOOD_RULES = {
  stressed: {
    category: 'Calm Your Mind',
    reason: 'Selected Calm Your Mind to help soften stress and anxious tension.',
  },
  sad: {
    category: 'Boost Your Mood',
    reason: 'Selected Boost Your Mood with warm, uplifting soundscapes.',
  },
  tired: {
    category: 'Sleep & Relax',
    reason: 'Selected Sleep & Relax for low-stimulation rest and recovery.',
  },
  calm: {
    category: 'Calm Your Mind',
    reason: 'Selected Calm Your Mind to preserve a steady, peaceful headspace.',
  },
  energetic: {
    category: 'Get Energised',
    reason: 'Selected Get Energised to match your active momentum.',
  },
  happy: {
    category: 'Boost Your Mood',
    reason: 'Selected Boost Your Mood to sustain positive, bright energy.',
  },
};

/**
 * Deterministically recommends curated playlists using explicit user-selected inputs.
 * Never reads private journal entries, mood history logs, or external AI APIs.
 */
export function recommendPlaylists({
  mood = 'calm',
  activity = 'studying',
  intention = '',
  limit = 3,
} = {}) {
  let primaryCategory = 'Calm Your Mind';
  let reason = 'Curated balance for calm everyday focus.';

  if (intention && INTENTION_CATEGORY_MAP[intention]) {
    primaryCategory = INTENTION_CATEGORY_MAP[intention];
    reason = `Prioritized "${primaryCategory}" based on your chosen intention.`;
  } else if (mood === 'stressed' && activity === 'studying') {
    primaryCategory = 'Calm Your Mind';
    reason =
      'Calm Your Mind is prioritized first to ease stress before easing into Deep Focus.';
  } else if (mood === 'sad' && activity !== 'resting') {
    primaryCategory = 'Boost Your Mood';
    reason = MOOD_RULES.sad.reason;
  } else if (activity && ACTIVITY_RULES[activity]) {
    primaryCategory = ACTIVITY_RULES[activity].category;
    reason = ACTIVITY_RULES[activity].reason;
  } else if (mood && MOOD_RULES[mood]) {
    primaryCategory = MOOD_RULES[mood].category;
    reason = MOOD_RULES[mood].reason;
  }

  const secondaryCategory =
    mood && MOOD_RULES[mood] && MOOD_RULES[mood].category !== primaryCategory
      ? MOOD_RULES[mood].category
      : null;

  const primaryList = getPlaylistsByCategory(primaryCategory);
  const secondaryList = secondaryCategory ? getPlaylistsByCategory(secondaryCategory) : [];

  const ordered = [...primaryList];
  for (const item of secondaryList) {
    if (!ordered.some((existing) => existing.id === item.id)) {
      ordered.push(item);
    }
  }
  for (const item of CURATED_PLAYLISTS) {
    if (ordered.length >= limit) break;
    if (!ordered.some((existing) => existing.id === item.id)) {
      ordered.push(item);
    }
  }

  return {
    primaryCategory,
    secondaryCategory,
    reason,
    playlists: ordered.slice(0, limit),
  };
}

/**
 * Lightweight client-side keyword detection on active AI Companion conversation turns
 * to offer an optional, non-autoplaying music suggestion pill.
 */
export function detectCompanionMusicSuggestion(messages = [], activeMode = 'guidance') {
  if (!Array.isArray(messages) || messages.length === 0) {
    return null;
  }

  const lastUserMsg = [...messages].reverse().find((m) => m?.sender === 'user');
  const text = (lastUserMsg?.text || '').toLowerCase();
  if (!text) return null;

  if (
    /\b(stress|stressed|anxious|anxiety|overwhelmed|panic|worried|tense|burnout)\b/.test(
      text
    )
  ) {
    return {
      category: 'Calm Your Mind',
      playlistId: 'calm-peaceful-piano',
      promptText: 'Would you like to listen to something calming?',
      actionLabel: 'Browse Calm Your Mind',
    };
  }

  if (
    /\b(sad|low|down|lonely|discouraged|upset|unhappy|heavy|cry)\b/.test(text)
  ) {
    return {
      category: 'Boost Your Mood',
      playlistId: 'mood-booster-spotify',
      promptText: 'Would you like an uplifting playlist to gently lift your mood?',
      actionLabel: 'Browse Boost Your Mood',
    };
  }

  if (
    /\b(sleep|insomnia|exhausted|tired|bedtime|unwind|rest|drained)\b/.test(text)
  ) {
    return {
      category: 'Sleep & Relax',
      playlistId: 'sleep-spotify-editorial',
      promptText: 'Would you like soft sleep or wind-down soundscapes right now?',
      actionLabel: 'Browse Sleep & Relax',
    };
  }

  if (
    /\b(study|studying|focus|exam|deadline|concentrate|coding|work|assignment|procrastinating)\b/.test(
      text
    ) ||
    activeMode === 'productivity'
  ) {
    return {
      category: 'Deep Focus',
      playlistId: 'focus-lofi-girl',
      promptText: 'Would you like steady focus music while you work through this?',
      actionLabel: 'Browse Deep Focus',
    };
  }

  if (
    /\b(workout|exercise|walk|run|energised|energized|energy|morning routine)\b/.test(
      text
    )
  ) {
    return {
      category: 'Get Energised',
      playlistId: 'energy-beast-mode',
      promptText: 'Want an energising playlist to help you build momentum?',
      actionLabel: 'Browse Get Energised',
    };
  }

  return null;
}
