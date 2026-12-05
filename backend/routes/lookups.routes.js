import { Router } from 'express';
import { getListingTypes, getAmenities, getReferencePoints, getFreeSlots } from '../controllers/lookups.controllers.js';

const router = Router();

router.get('/listing-types', getListingTypes);
router.get('/amenities', getAmenities);
router.get('/reference-points', getReferencePoints);
router.get('/registration/free-slots', getFreeSlots);

export default router;