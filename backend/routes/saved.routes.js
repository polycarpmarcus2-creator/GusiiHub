import { Router } from 'express';
import { listSaved, saveListing, unsaveListing } from '../controllers/saved.controllers.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.use(authenticate);

router.get('/', listSaved);
router.post('/:listingId', saveListing);
router.delete('/:listingId', unsaveListing);

export default router;