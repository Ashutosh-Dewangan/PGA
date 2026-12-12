import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import companionRoutes from './companionRoutes.js';
import plannerRoutes from './plannerRoutes.js';
import insightsRoutes from './insightsRoutes.js';
import journeyRoutes from './journeyRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/companion', companionRoutes);
router.use('/planner', plannerRoutes);
router.use('/insights', insightsRoutes);
router.use('/journeys', journeyRoutes);

export default router;
