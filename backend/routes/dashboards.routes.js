import { Router } from 'express';
import { landlordDashboard, landlordProperties, tenantDashboard } from '../controllers/dashboards.controllers.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();

router.get('/landlord/dashboard', authenticate, requireRole('landlord', 'admin'), landlordDashboard);
router.get('/landlord/properties', authenticate, requireRole('landlord', 'admin'), landlordProperties);
router.get('/tenant/dashboard', authenticate, tenantDashboard);

export default router;