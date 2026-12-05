import {
    getSavedListings, saveListing as insertSavedListing, unsaveListing as removeSavedListing
} from '../models/saved.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toPositiveInteger, getPaging } from '../utils/parse.js';

export const listSaved = asyncHandler(async (req, res) => {
    const paging = getPaging(req.query);

    if (!paging) {
        return res.status(400).json({ error: 'page and limit must be positive whole numbers' });
    }

    const offset = (paging.page - 1) * paging.limit;
    const { data, total } = await getSavedListings(req.user.id, paging.limit, offset);

    res.json({ data, page: paging.page, limit: paging.limit, total });
});

export const saveListing = asyncHandler(async (req, res) => {
    const listingId = toPositiveInteger(req.params.listingId);

    if (listingId === null) {
        return res.status(400).json({ error: 'Listing id must be a positive number' });
    }

    let saved;

    try {
        saved = await insertSavedListing(req.user.id, listingId);
    } catch (error) {
        if (error.code === '23503') {
            return res.status(404).json({ error: 'Listing not found' });
        }
        throw error;
    }

    if (!saved) {
        return res.status(409).json({ error: 'You have already saved this listing' });
    }

    res.status(201).json({ listing_id: saved.listing_id });
});

export const unsaveListing = asyncHandler(async (req, res) => {
    const listingId = toPositiveInteger(req.params.listingId);

    if (listingId === null) {
        return res.status(400).json({ error: 'Listing id must be a positive number' });
    }

    const removed = await removeSavedListing(req.user.id, listingId);

    if (!removed) {
        return res.status(404).json({ error: 'This listing is not in your saved list' });
    }

    res.status(204).send();
});