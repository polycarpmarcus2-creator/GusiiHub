import { Router } from 'express';
import { listNotifications, markNotificationRead } from '../controllers/notifications.controllers.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.use(authenticate);

router.get('/', listNotifications);
router.patch('/:id/read', markNotificationRead);

export default router;