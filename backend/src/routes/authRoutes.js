import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  getCurrentUserProfile,
  updateCurrentUserProfile,
} from '../controllers/authController.js';

const router = Router();

router.get('/me', requireAuth, getCurrentUserProfile);
router.patch('/profile', requireAuth, updateCurrentUserProfile);

export default router;
