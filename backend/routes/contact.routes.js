import { Router } from 'express';
import { submitContactMessage } from '../controllers/contact.controllers.js';
import { limitContactSubmissions } from '../middleware/contactRateLimit.js';

const router = Router();
router.post('/', limitContactSubmissions, submitContactMessage);
export default router;
