import { Router } from 'express';
import listingRoutes from './listings.routes.js';

const router = Router();

router.use('/listings', listingRoutes);

export default router;