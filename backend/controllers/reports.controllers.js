import { createReport } from '../models/reports.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toPositiveInteger, cleanText, isTextOrNull } from '../utils/parse.js';

export const addReport = asyncHandler(async (req, res) => {
    const { listing_id, property_id, reason, details } = req.body || {};

    const listingId = listing_id === undefined ? null : toPositiveInteger(listing_id);
    const propertyId = property_id === undefined ? null : toPositiveInteger(property_id);

    const listingBad = listing_id !== undefined && listingId === null;
    const propertyBad = property_id !== undefined && propertyId === null;

    if (listingBad || propertyBad) {
        return res.status(400).json({ error: 'listing_id and property_id must be positive whole numbers' });
    }

    if (listingId === null && propertyId === null) {
        return res.status(400).json({ error: 'Send a listing_id or a property_id' });
    }

    const cleanReason = cleanText(reason);

    if (cleanReason === null || cleanReason.length > 100) {
        return res.status(400).json({ error: 'reason is required and must be 100 characters or fewer' });
    }

    if (details !== undefined && !isTextOrNull(details)) {
        return res.status(400).json({ error: 'details must be text' });
    }

    let report;

    try {
        report = await createReport(req.user.id, listingId, propertyId, cleanReason, cleanText(details));
    } catch (error) {
        if (error.code === '23503') {
            return res.status(404).json({ error: 'That listing or property does not exist' });
        }
        throw error;
    }

    res.status(201).json({ report });
});