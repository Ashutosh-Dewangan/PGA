import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { postJourneyAssist } from '../controllers/journeyController.js';

const router = Router();
const journeyRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
  message: 'Too many Guided Journey assistant requests. Please wait a moment.',
});

router.post('/assist', requireAuth, journeyRateLimiter, postJourneyAssist);

export default router;
