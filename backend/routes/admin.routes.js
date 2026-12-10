import { Router } from 'express';
import {
    listPendingProperties, recordVisit, decideVerification,
    listReports, resolveReport, listUsers, changeUserRole,
    recordRegistrationPayment
} from '../controllers/admin.controllers.js';
import { createAd, editAd, removeAd ,listAllAds} from '../controllers/ads.controllers.js';
import { authenticate } from '../middleware/authenticate.js';
import { listContactMessages, changeContactMessage } from '../controllers/contact.controllers.js';
import { getAdminMarketplaceItems, moderateMarketplaceItem, removeAdminMarketplaceItem } from '../controllers/marketplace.controllers.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();

router.use(authenticate, requireRole('admin'));

router.get('/properties/pending', listPendingProperties);
router.post('/properties/:id/visits', recordVisit);
router.patch('/properties/:id/verify', decideVerification);
router.get('/ads', listAllAds);
router.get('/reports', listReports);
router.get('/contact-messages', listContactMessages);
router.patch('/contact-messages/:id', changeContactMessage);
router.get('/marketplace-items', getAdminMarketplaceItems);
router.patch('/marketplace-items/:id', moderateMarketplaceItem);
router.delete('/marketplace-items/:id', removeAdminMarketplaceItem);
router.patch('/reports/:id', resolveReport);

router.get('/users', listUsers);
router.patch('/users/:id/role', changeUserRole);

router.post('/registration-payments', recordRegistrationPayment);

router.post('/ads', createAd);
router.patch('/ads/:id', editAd);
router.delete('/ads/:id', removeAd);

export default router;
