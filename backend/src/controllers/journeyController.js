import {
  VALID_JOURNEY_ACTIONS,
  generateJourneyAssistance,
} from '../services/journeyAiService.js';

export async function postJourneyAssist(req, res, next) {
  try {
    const body = req.body || {};
    if (typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object.' });
    }

    const action = typeof body.action === 'string' ? body.action.trim().toLowerCase() : 'approach';
    if (!VALID_JOURNEY_ACTIONS.has(action)) {
      return res.status(400).json({
        error: 'Unsupported action. Allowed values: explain, explore, approach, summarize.',
      });
    }

    const journeyTitle =
      typeof body.journeyTitle === 'string' ? body.journeyTitle.trim().slice(0, 120) : '';
    const dayTitle =
      typeof body.dayTitle === 'string' ? body.dayTitle.trim().slice(0, 140) : '';
    const dayNumber = Number(body.dayNumber);

    if (!journeyTitle || !dayTitle || !Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 31) {
      return res.status(400).json({
        error: 'journeyTitle, dayTitle, and valid dayNumber (1-31) are required.',
      });
    }

    const introduction =
      typeof body.introduction === 'string' ? body.introduction.trim().slice(0, 800) : '';
    const guidedActivity =
      typeof body.guidedActivity === 'string' ? body.guidedActivity.trim().slice(0, 1000) : '';
    const reflectionQuestions = Array.isArray(body.reflectionQuestions)
      ? body.reflectionQuestions
          .slice(0, 5)
          .map((q) => String(q || '').trim().slice(0, 300))
          .filter(Boolean)
      : [];
    const userReflection =
      typeof body.userReflection === 'string' ? body.userReflection.trim().slice(0, 2500) : '';

    const result = await generateJourneyAssistance({
      action,
      journeyTitle,
      dayNumber,
      dayTitle,
      introduction,
      guidedActivity,
      reflectionQuestions,
      userReflection,
      forceDeterministic: body.forceDeterministic === true,
    });

    return res.status(200).json({
      action,
      ...result,
    });
  } catch (err) {
    return next(err);
  }
}
