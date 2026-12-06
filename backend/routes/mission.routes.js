import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/requireRole.js';
import {
    listPublicMissionLeads, submitMissionInquiry, listMissionLeads, addMissionLead,
    reviewMissionLead, listMissionInquiries, changeMissionInquiry
} from '../controllers/mission.controllers.js';

const router = Router();
const admin = [authenticate, requireRole('admin')];

router.get('/listings', listPublicMissionLeads);
router.post('/listings/:id/inquiries', submitMissionInquiry);
router.get('/admin/leads', ...admin, listMissionLeads);
router.post('/admin/leads', ...admin, addMissionLead);
router.patch('/admin/leads/:id', ...admin, reviewMissionLead);
router.get('/admin/inquiries', ...admin, listMissionInquiries);
router.patch('/admin/inquiries/:id', ...admin, changeMissionInquiry);

export default router;
