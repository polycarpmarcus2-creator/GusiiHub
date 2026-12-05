import { Router } from 'express';
import { removePhoto } from '../controllers/photos.controllers.js';
import { authenticate } from '../middleware/authenticate.js';
import { requirePhotoOwner } from '../middleware/requirePhotoOwner.js';

const router = Router();

router.delete('/:id', authenticate, requirePhotoOwner, removePhoto);

export default router;