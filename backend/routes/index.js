import { Router } from 'express';
import listingRoutes from './listings.routes.js';
import authRoutes from './auth.routes.js';
import lookupsRoutes from './lookups.routes.js';

const router = Router();

router.use('/listings', listingRoutes);
router.use('/auth', authRoutes);
router.use('/',lookupsRoutes);

export default router;