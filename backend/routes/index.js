import { Router } from 'express';
import listingRoutes from './listings.routes.js';
import authRoutes from './auth.routes.js';
import propertyRoutes from './properties.routes.js'

const router = Router();

router.use('/listings', listingRoutes);
router.use('/auth', authRoutes);
router.use('properties',propertyRoutes)

export default router;