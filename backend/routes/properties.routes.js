import { Router } from 'express';
import { addProperty, editProperty, removeProperty, getProperty , listPropertyListings } from '../controllers/properties.controllers.js';
import { addListing } from '../controllers/listings.controllers.js';
import { addPropertyPhoto, listManagePropertyPhotos } from '../controllers/photos.controllers.js';
import { listPropertyReviews, addReview } from '../controllers/reviews.controllers.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/requireRole.js';
import { requirePropertyOwner } from '../middleware/requirePropertyOwner.js';
import { uploadImage } from '../middleware/upload.js';

const router = Router();


router.get('/:id/listings', authenticate, requireRole('landlord', 'admin'), requirePropertyOwner, listPropertyListings);
router.get('/:id/photos', authenticate, requireRole('landlord', 'admin'), requirePropertyOwner, listManagePropertyPhotos);
router.get('/:id', getProperty);
router.get('/:id/reviews', listPropertyReviews);
router.post('/:id/reviews', authenticate, addReview);

router.post('/', authenticate, requireRole('landlord', 'admin'), addProperty);
router.patch('/:id', authenticate, requireRole('landlord', 'admin'), requirePropertyOwner, editProperty);
router.delete('/:id', authenticate, requireRole('landlord', 'admin'), requirePropertyOwner, removeProperty);
router.post('/:id/listings', authenticate, requireRole('landlord', 'admin'), requirePropertyOwner, addListing);
router.post('/:id/photos', authenticate, requireRole('landlord', 'admin'), requirePropertyOwner, uploadImage, addPropertyPhoto);

export default router;