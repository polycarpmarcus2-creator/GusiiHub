import {
    getActiveAds, getAllAds, createAd as insertAd, updateAd, deleteAd
} from '../models/ads.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toPositiveInteger, cleanText, isTextOrNull, isValidDate } from '../utils/parse.js';

export const listActiveAds = asyncHandler(async (req, res) => {
    const placement = cleanText(req.query.placement) ?? undefined;

    res.json(await getActiveAds(placement));
});

export const createAd = asyncHandler(async (req, res) => {
    const { business_name, image_url, link_url, placement, start_date, end_date } = req.body || {};

    const businessName = cleanText(business_name);
    const imageUrl = cleanText(image_url);

    if (businessName === null || imageUrl === null) {
        return res.status(400).json({ error: 'business_name and image_url are required' });
    }

    if (link_url !== undefined && !isTextOrNull(link_url)) {
        return res.status(400).json({ error: 'link_url must be text' });
    }

    const cleanPlacement = cleanText(placement);

    if (placement !== undefined && (cleanPlacement === null || cleanPlacement.length > 30)) {
        return res.status(400).json({ error: 'placement must be text of 30 characters or fewer' });
    }

    if (start_date !== undefined && !isValidDate(start_date)) {
        return res.status(400).json({ error: 'start_date must look like 2026-12-31' });
    }

    if (end_date !== undefined && end_date !== null && !isValidDate(end_date)) {
        return res.status(400).json({ error: 'end_date must look like 2026-12-31' });
    }

    const ad = await insertAd(businessName, imageUrl, cleanText(link_url), cleanPlacement, start_date ?? null, end_date ?? null);

    res.status(201).json({ ad });
});

export const editAd = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);

    if (id === null) {
        return res.status(400).json({ error: 'Ad id must be a positive number' });
    }

    const body = req.body || {};
    const changes = {};

    const requiredTextFields = [['business_name', 'businessName'], ['image_url', 'imageUrl'], ['placement', 'placement']];

    for (const [field, key] of requiredTextFields) {
        if (body[field] === undefined) continue;

        const cleaned = cleanText(body[field]);

        if (cleaned === null) {
            return res.status(400).json({ error: `${field} must be text and not empty` });
        }
        changes[key] = cleaned;
    }

    if (body.link_url !== undefined) {
        if (!isTextOrNull(body.link_url)) {
            return res.status(400).json({ error: 'link_url must be text' });
        }
        changes.linkUrl = cleanText(body.link_url);
    }

    if (body.start_date !== undefined) {
        if (!isValidDate(body.start_date)) {
            return res.status(400).json({ error: 'start_date must look like 2026-12-31' });
        }
        changes.startDate = body.start_date;
    }

    if (body.end_date !== undefined) {
        if (body.end_date !== null && !isValidDate(body.end_date)) {
            return res.status(400).json({ error: 'end_date must look like 2026-12-31' });
        }
        changes.endDate = body.end_date;
    }

    if (body.is_active !== undefined) {
        if (typeof body.is_active !== 'boolean') {
            return res.status(400).json({ error: 'is_active must be true or false' });
        }
        changes.isActive = body.is_active;
    }

    if (Object.keys(changes).length === 0) {
        return res.status(400).json({ error: 'Send at least one field to change' });
    }

    const ad = await updateAd(id, changes);

    if (!ad) {
        return res.status(404).json({ error: 'Ad not found' });
    }

    res.json({ ad });
});

export const removeAd = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);

    if (id === null) {
        return res.status(400).json({ error: 'Ad id must be a positive number' });
    }

    const deleted = await deleteAd(id);

    if (!deleted) {
        return res.status(404).json({ error: 'Ad not found' });
    }

    res.status(204).send();
});


export const listAllAds = asyncHandler(async (req, res) => {
    res.json(await getAllAds());
});
