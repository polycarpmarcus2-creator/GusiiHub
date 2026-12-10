import { Router } from 'express';
import { changeMyMarketplaceAvailability, getMarketplaceItems, getMyMarketplaceItems, removeMyMarketplaceItem, submitMarketplaceItem } from '../controllers/marketplace.controllers.js';
import { authenticate } from '../middleware/authenticate.js';
import { uploadMarketplaceImages } from '../middleware/uploadMarketplaceImages.js';

const router = Router();
router.get('/', getMarketplaceItems);
router.get('/mine', authenticate, getMyMarketplaceItems);
router.patch('/:id/availability', authenticate, changeMyMarketplaceAvailability);
router.delete('/:id', authenticate, removeMyMarketplaceItem);
router.post('/', authenticate, uploadMarketplaceImages, submitMarketplaceItem);
export default router;
