import { Router } from 'express';
import { addProperty } from '../controllers/properties.controllers.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();

router.post('/', authenticate, requireRole('landlord', 'admin'), addProperty);

export default router;