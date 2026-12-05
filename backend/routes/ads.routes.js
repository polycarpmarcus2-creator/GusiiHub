import { Router } from 'express';
import { listActiveAds } from '../controllers/ads.controllers.js';

const router = Router();

router.get('/', listActiveAds);

export default router;