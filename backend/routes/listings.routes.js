import { Router } from 'express';
import {
    getListings, aiSearchListings, getListing, getListingContact,
    changeListingStatus, editListing, removeListing
} from '../controllers/listings.controllers.js';
import { addListingPhoto } from '../controllers/photos.controllers.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/requireRole.js';
import { requireListingOwner } from '../middleware/requireListingOwner.js';
import { uploadImage } from '../middleware/upload.js';
import { limitAiSearch } from '../middleware/aiSearchRateLimit.js';

const router = Router();

router.get('/', getListings);
router.post('/ai-search', limitAiSearch, aiSearchListings);
router.get('/:id', getListing);
router.get('/:id/contact', authenticate, getListingContact);
router.post('/:id/photos', authenticate, requireRole('landlord', 'admin'), requireListingOwner, uploadImage, addListingPhoto);
router.patch('/:id/status', authenticate, requireRole('landlord', 'admin'), requireListingOwner, changeListingStatus);
router.patch('/:id', authenticate, requireRole('landlord', 'admin'), requireListingOwner, editListing);
router.delete('/:id', authenticate, requireRole('landlord', 'admin'), requireListingOwner, removeListing);

export default router;