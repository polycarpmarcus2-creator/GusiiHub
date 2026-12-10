import { Router } from 'express';
import listingRoutes from './listings.routes.js';
import propertyRoutes from './properties.routes.js';
import authRoutes from './auth.routes.js';
import userRoutes from './users.routes.js';
import photoRoutes from './photos.routes.js';
import reviewRoutes from './reviews.routes.js';
import savedRoutes from './saved.routes.js';
import reportRoutes from './reports.routes.js';
import notificationRoutes from './notifications.routes.js';
import analyticsRoutes from './analytics.routes.js';
import adRoutes from './ads.routes.js';
import adminRoutes from './admin.routes.js';
import lookupRoutes from './lookups.routes.js';
import dashboardRoutes from './dashboards.routes.js';
import missionRoutes from './mission.routes.js';
import contactRoutes from './contact.routes.js';
import marketplaceRoutes from './marketplace.routes.js';

const router = Router();

router.use('/listings', listingRoutes);
router.use('/properties', propertyRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/photos', photoRoutes);
router.use('/reviews', reviewRoutes);
router.use('/saved', savedRoutes);
router.use('/reports', reportRoutes);
router.use('/notifications', notificationRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/ads', adRoutes);
router.use('/admin', adminRoutes);
router.use('/mission', missionRoutes);
router.use('/contact', contactRoutes);
router.use('/marketplace', marketplaceRoutes);

router.use('/', lookupRoutes);
router.use('/', dashboardRoutes);

export default router;
