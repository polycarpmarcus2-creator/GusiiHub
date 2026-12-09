import {
    getPublicMissionLeads, createMissionLead, getAdminMissionLeads,
    updateMissionLead, createMissionInquiry, getMissionInquiries, updateMissionInquiry,
    createMissionSource, getMissionSources, updateMissionSource
} from '../models/mission.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cleanText, toPositiveInteger, toNonNegativeNumber } from '../utils/parse.js';
import { extractMissionDetails } from '../services/missionAi.services.js';
import { isStorageConfigured, uploadImageBuffer, deleteImage } from '../services/cloudinary.services.js';

const VALID_PLATFORMS = ['manual', 'facebook', 'tiktok', 'whatsapp', 'other'];
const VALID_VERIFY = ['pending', 'verified', 'rejected'];
const VALID_AVAILABILITY = ['vacant', 'occupied', 'unknown'];

export const listPublicMissionLeads = asyncHandler(async (req, res) => {
    res.json(await getPublicMissionLeads());
});

export const submitMissionInquiry = asyncHandler(async (req, res) => {
    const leadId = toPositiveInteger(req.params.id);
    const tenantName = cleanText(req.body?.tenant_name);
    const tenantPhone = cleanText(req.body?.tenant_phone);
    const message = cleanText(req.body?.message);
    if (leadId === null || tenantName === null || tenantPhone === null) {
        return res.status(400).json({ error: 'A valid listing, your name, and phone number are required' });
    }
    const inquiry = await createMissionInquiry(leadId, tenantName, tenantPhone, message);
    if (!inquiry) return res.status(404).json({ error: 'This listing is no longer available' });
    res.status(201).json({ message: 'Your request was sent to GusiiHub for follow-up', inquiry_id: inquiry.id });
});

export const listMissionLeads = asyncHandler(async (req, res) => {
    res.json(await getAdminMissionLeads());
});

export const saveMissionSource = asyncHandler(async (req, res) => {
    const sourcePlatform = cleanText(req.body?.source_platform);
    const sourceUrl = cleanText(req.body?.source_url);
    if (!sourcePlatform || !['facebook', 'tiktok', 'whatsapp', 'other'].includes(sourcePlatform)) {
        return res.status(400).json({ error: 'Choose a supported social source' });
    }
    if (!sourceUrl || sourceUrl.length > 2000) return res.status(400).json({ error: 'Enter a valid post link' });
    let parsedUrl;
    try { parsedUrl = new URL(sourceUrl); } catch { return res.status(400).json({ error: 'Enter a valid post link' }); }
    if (parsedUrl.protocol !== 'https:') return res.status(400).json({ error: 'Post links must use https://' });
    const source = await createMissionSource(sourcePlatform, parsedUrl.toString(), req.user.id);
    res.status(201).json({ source });
});

export const listMissionSources = asyncHandler(async (req, res) => {
    res.json(await getMissionSources());
});

export const reviewMissionSource = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);
    const status = req.body?.status;
    if (id === null) return res.status(400).json({ error: 'Source id must be a positive number' });
    if (!['new', 'reviewed', 'converted', 'rejected'].includes(status)) return res.status(400).json({ error: 'Invalid source status' });
    const notes = req.body?.admin_notes === undefined ? null : (cleanText(req.body.admin_notes) ?? '');
    const source = await updateMissionSource(id, status, notes);
    if (!source) return res.status(404).json({ error: 'Saved post link not found' });
    res.json({ source });
});

export const analyzeMissionFrames = asyncHandler(async (req, res) => {
    const frames = req.files || [];
    if (!frames.length || frames.length > 8) return res.status(400).json({ error: 'Upload between 1 and 8 extracted frames' });
    if (req.body?.permission_confirmed !== 'true') return res.status(400).json({ error: 'Confirm you have permission to process these video frames' });
    const result = await extractMissionDetails(frames.map(file => ({ buffer: file.buffer, mimetype: file.mimetype })));
    res.json(result);
});

export const addMissionVideoLead = asyncHandler(async (req, res) => {
    const files = req.files || [];
    if (!files.length || files.length > 8) return res.status(400).json({ error: 'Select between 1 and 8 property frames' });
    if (!isStorageConfigured()) return res.status(503).json({ error: 'Photo storage is not configured. Set the Cloudinary environment variables first.' });
    const body = req.body || {};
    if (body.permission_confirmed !== 'true') return res.status(400).json({ error: 'Confirm you have permission to use these property photos' });
    const title = cleanText(body.title);
    const houseType = cleanText(body.house_type);
    const area = cleanText(body.area);
    const rent = toNonNegativeNumber(body.rent_amount);
    const posterContact = cleanText(body.poster_contact);
    const platform = cleanText(body.source_platform) || 'manual';
    if (!title || !houseType || !area || rent === null || !posterContact) return res.status(400).json({ error: 'Complete the title, house type, Kisii area, rent and poster contact before saving' });
    if (!/kisii/i.test(area)) return res.status(400).json({ error: 'Mission leads must be located in or around Kisii town. Include Kisii in the area.' });
    if (!VALID_PLATFORMS.includes(platform)) return res.status(400).json({ error: 'Unsupported source platform' });

    const uploaded = [];
    try {
        for (const file of files) uploaded.push(await uploadImageBuffer(file.buffer, 'gusiihub/mission'));
        const lead = await createMissionLead({
            title, house_type: houseType, area, rent_amount: rent,
            description: cleanText(body.description), image_urls: uploaded.map(image => image.url),
            source_platform: platform, source_url: cleanText(body.source_url),
            poster_name: cleanText(body.poster_name), poster_contact: posterContact,
            admin_notes: cleanText(body.admin_notes)
        }, req.user.id);
        res.status(201).json({ lead });
    } catch (error) {
        await Promise.allSettled(uploaded.map(image => deleteImage(image.publicId)));
        throw error;
    }
});

export const addMissionLead = asyncHandler(async (req, res) => {
    const body = req.body || {};
    const title = cleanText(body.title);
    const houseType = cleanText(body.house_type);
    const area = cleanText(body.area);
    const rent = toNonNegativeNumber(body.rent_amount);
    const posterContact = cleanText(body.poster_contact);
    const platform = cleanText(body.source_platform) || 'manual';
    const images = body.image_urls === undefined ? [] : body.image_urls;
    if (!title || !houseType || !area || rent === null || !posterContact) {
        return res.status(400).json({ error: 'Title, house type, Kisii area, rent and poster contact are required' });
    }
    if (!/kisii/i.test(area)) return res.status(400).json({ error: 'Mission leads must be located in or around Kisii town. Include Kisii in the area.' });
    if (!VALID_PLATFORMS.includes(platform)) return res.status(400).json({ error: 'Unsupported source platform' });
    if (!Array.isArray(images) || images.length > 8 || images.some(url => typeof url !== 'string' || !/^https:\/\//i.test(url))) {
        return res.status(400).json({ error: 'Add up to 8 image links, each starting with https://' });
    }
    const lead = await createMissionLead({
        title, house_type: houseType, area, rent_amount: rent,
        description: cleanText(body.description), image_urls: images,
        source_platform: platform, source_url: cleanText(body.source_url),
        poster_name: cleanText(body.poster_name), poster_contact: posterContact,
        admin_notes: cleanText(body.admin_notes)
    }, req.user.id);
    res.status(201).json({ lead });
});

export const reviewMissionLead = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);
    if (id === null) return res.status(400).json({ error: 'Lead id must be a positive number' });
    const body = req.body || {};
    const changes = {};
    if (body.verification_status !== undefined) {
        if (!VALID_VERIFY.includes(body.verification_status)) return res.status(400).json({ error: 'Invalid verification status' });
        changes.verification_status = body.verification_status;
    }
    if (body.availability_status !== undefined) {
        if (!VALID_AVAILABILITY.includes(body.availability_status)) return res.status(400).json({ error: 'Invalid availability status' });
        changes.availability_status = body.availability_status;
    }
    if (body.is_published !== undefined) {
        if (typeof body.is_published !== 'boolean') return res.status(400).json({ error: 'is_published must be true or false' });
        changes.is_published = body.is_published;
    }
    if (body.admin_notes !== undefined) changes.admin_notes = cleanText(body.admin_notes) ?? '';
    if (Object.keys(changes).length === 0) return res.status(400).json({ error: 'No review changes supplied' });
    if (changes.is_published === true) {
        const current = (await getAdminMissionLeads()).find(lead => String(lead.id) === String(id));
        if (!current) return res.status(404).json({ error: 'Mission lead not found' });
        if ((changes.verification_status ?? current.verification_status) !== 'verified' ||
            (changes.availability_status ?? current.availability_status) !== 'vacant') {
            return res.status(409).json({ error: 'Confirm the listing is real and vacant before publishing' });
        }
    }
    const lead = await updateMissionLead(id, changes);
    if (!lead) return res.status(404).json({ error: 'Mission lead not found' });
    res.json({ lead });
});

export const listMissionInquiries = asyncHandler(async (req, res) => {
    res.json(await getMissionInquiries());
});

export const changeMissionInquiry = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);
    const status = req.body?.status;
    if (id === null) return res.status(400).json({ error: 'Inquiry id must be a positive number' });
    if (!['new', 'contacted', 'closed'].includes(status)) return res.status(400).json({ error: 'Status must be new, contacted or closed' });
    const inquiry = await updateMissionInquiry(id, status);
    if (!inquiry) return res.status(404).json({ error: 'Inquiry not found' });
    res.json({ inquiry });
});
