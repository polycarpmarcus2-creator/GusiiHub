import { Router } from 'express';
import { editReview, removeReview } from '../controllers/reviews.controllers.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireReviewOwner } from '../middleware/requireReviewOwner.js';

const router = Router();

router.patch('/:id', authenticate, requireReviewOwner, editReview);
router.delete('/:id', authenticate, requireReviewOwner, removeReview);

export default router;