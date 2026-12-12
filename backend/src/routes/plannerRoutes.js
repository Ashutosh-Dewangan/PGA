import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { postGenerateDailyPlan } from '../controllers/plannerController.js';

const router = Router();
const plannerRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 15,
  message: 'Too many Daily Planner generation requests. Please wait a moment.',
});

router.post('/generate', requireAuth, plannerRateLimiter, postGenerateDailyPlan);

export default router;
