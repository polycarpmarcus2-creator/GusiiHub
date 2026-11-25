import {Router} from 'express';

import {getListingTypes} from '../controllers/lookups.controllers.js';

const router =Router();

router.get('/listing-types',getListingTypes);


export default router;