import { Router } from 'express';
import { rentAnalytics } from '../controllers/analytics.controllers.js';

const router = Router();

router.get('/rent', rentAnalytics);

export default router;