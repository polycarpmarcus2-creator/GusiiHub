import { Router } from 'express';
import listingRoutes from './listings.routes.js';
import authRoutes from './auth.routes.js';

const router = Router();

router.use('/listings', listingRoutes);
router.use('/auth', authRoutes);

export default router;