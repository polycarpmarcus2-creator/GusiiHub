import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/requireRole.js';
import {
    listPublicMissionLeads, submitMissionInquiry, listMissionLeads, addMissionLead,
    reviewMissionLead, listMissionInquiries, changeMissionInquiry, analyzeMissionFrames, addMissionVideoLead,
    saveMissionSource, listMissionSources, reviewMissionSource
} from '../controllers/mission.controllers.js';
import { missionFrames } from '../middleware/missionFrames.js';

const router = Router();
const admin = [authenticate, requireRole('admin')];

router.get('/listings', listPublicMissionLeads);
router.post('/listings/:id/inquiries', submitMissionInquiry);
router.get('/admin/leads', ...admin, listMissionLeads);
router.post('/admin/leads', ...admin, addMissionLead);
router.get('/admin/sources', ...admin, listMissionSources);
router.post('/admin/sources', ...admin, saveMissionSource);
router.patch('/admin/sources/:id', ...admin, reviewMissionSource);
router.post('/admin/analyze-frames', ...admin, missionFrames, analyzeMissionFrames);
router.post('/admin/video-leads', ...admin, missionFrames, addMissionVideoLead);
router.patch('/admin/leads/:id', ...admin, reviewMissionLead);
router.get('/admin/inquiries', ...admin, listMissionInquiries);
router.patch('/admin/inquiries/:id', ...admin, changeMissionInquiry);

export default router;
