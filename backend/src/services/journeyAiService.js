import { generateGeminiResponse } from './geminiClient.js';

export const VALID_JOURNEY_ACTIONS = new Set([
  'explain',
  'explore',
  'approach',
  'summarize',
]);

function buildDeterministicJourneyHelp({
  action,
  dayNumber,
  dayTitle,
  guidedActivity,
  reflectionQuestions,
  userReflection,
}) {
  const firstQuestion = Array.isArray(reflectionQuestions) && reflectionQuestions[0]
    ? reflectionQuestions[0]
    : 'What stood out most to you while doing this exercise?';

  if (action === 'explain') {
    return `Day ${dayNumber} ("${dayTitle}") encourages noticing your current patterns calmly without self-criticism. Focus on one concrete detail from today's activity: "${guidedActivity}".`;
  }
  if (action === 'explore') {
    return `To explore "${firstQuestion}", try writing down 2 concrete moments from this week and notice what helped you feel steadier versus what felt draining.`;
  }
  if (action === 'summarize') {
    if (!userReflection?.trim()) {
      return 'Write a few honest sentences in your Day reflection box first, then click Summarise to distill your key takeaway.';
    }
    return `Your reflection highlights thoughtful awareness around Day ${dayNumber} ("${dayTitle}"). Consider saving one actionable phrase from what you wrote into your private Journal for later review.`;
  }
  return `Start small: set a quiet 5-minute timer, read "${guidedActivity}" once, and jot down rough bullet points before refining anything.`;
}

export async function generateJourneyAssistance({
  action = 'approach',
  journeyTitle,
  dayNumber,
  dayTitle,
  introduction = '',
  guidedActivity = '',
  reflectionQuestions = [],
  userReflection = '',
  forceDeterministic = false,
}) {
  const fallback = buildDeterministicJourneyHelp({
    action,
    dayNumber,
    dayTitle,
    guidedActivity,
    reflectionQuestions,
    userReflection,
  });

  if (forceDeterministic) {
    return { reply: fallback, generationSource: 'deterministic', aiFallbackUsed: false };
  }

  const systemInstruction = `You assist PGA users working through a Guided Personal Journey activity.
Guidelines:
- Keep answers warm, structured, and concise (2-4 short sentences or bullets).
- Action guide:
  * explain: clarify what today's activity invites and why it helps self-reflection.
  * explore: offer 2 gentle angles to unpack today's reflection questions.
  * approach: suggest a low-friction 5-minute way to do today's activity calmly.
  * summarize: reflect back key themes from the user's own written reflection faithfully.
- NEVER guarantee psychological, therapeutic, or behavioural outcomes.
- NEVER diagnose conditions or fabricate facts not shared here.`;

  const prompt = JSON.stringify({
    action,
    journeyTitle,
    dayNumber,
    dayTitle,
    introduction: String(introduction).slice(0, 400),
    guidedActivity: String(guidedActivity).slice(0, 500),
    reflectionQuestions: (Array.isArray(reflectionQuestions) ? reflectionQuestions : []).slice(0, 4),
    userReflection: action === 'summarize' ? String(userReflection).slice(0, 1500) : '',
  });

  try {
    const { text } = await generateGeminiResponse({
      systemInstruction,
      prompt,
      expectJson: false,
      stageLabel: 'Guided Journeys',
      maxOutputTokens: 600,
      temperature: 0.6,
    });

    return {
      reply: text,
      generationSource: 'gemini',
      aiFallbackUsed: false,
    };
  } catch (err) {
    return {
      reply: fallback,
      generationSource: 'deterministic',
      aiFallbackUsed: true,
      fallbackReason: err?.message || 'AI helper temporarily unavailable; using built-in guide.',
    };
  }
}
