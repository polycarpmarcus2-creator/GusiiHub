import { Router } from 'express';
import { register, login, getMe, googleStart, googleCallback } from '../controllers/auth.controllers.js';
import { requestPasswordReset, resetPassword } from '../controllers/passwordReset.controllers.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', requestPasswordReset);
router.post('/reset-password', resetPassword);
router.get('/me', authenticate, getMe);
router.get('/google', googleStart);
router.get('/google/callback', googleCallback);

export default router;
