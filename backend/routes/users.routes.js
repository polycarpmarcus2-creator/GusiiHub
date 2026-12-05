import { Router } from 'express';
import { updateMe, getMyPreferences, saveMyPreferences } from '../controllers/users.controllers.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.use(authenticate);

router.patch('/me', updateMe);
router.get('/me/preferences', getMyPreferences);
router.put('/me/preferences', saveMyPreferences);

export default router;