import { Router } from 'express';
import { addReport } from '../controllers/reports.controllers.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.post('/', authenticate, addReport);

export default router;