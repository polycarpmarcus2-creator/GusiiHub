import { Router } from 'express';
import { getMarketplaceItems, getMyMarketplaceItems, submitMarketplaceItem } from '../controllers/marketplace.controllers.js';
import { authenticate } from '../middleware/authenticate.js';
import { uploadMarketplaceImages } from '../middleware/uploadMarketplaceImages.js';

const router = Router();
router.get('/', getMarketplaceItems);
router.get('/mine', authenticate, getMyMarketplaceItems);
router.post('/', authenticate, uploadMarketplaceImages, submitMarketplaceItem);
export default router;
