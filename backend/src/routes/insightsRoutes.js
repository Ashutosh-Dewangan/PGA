import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { postGenerateWeeklyInsights } from '../controllers/insightsController.js';

const router = Router();
const insightsRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 12,
  message: 'Too many Weekly Insights generation requests. Please wait a moment.',
});

router.post('/generate', requireAuth, insightsRateLimiter, postGenerateWeeklyInsights);

export default router;
