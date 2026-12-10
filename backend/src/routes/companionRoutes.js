import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { postCompanionChat } from '../controllers/companionController.js';

const router = Router();

const companionRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
});

router.post('/chat', requireAuth, companionRateLimiter, postCompanionChat);

export default router;
