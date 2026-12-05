import { getAllListingTypes, getAllAmenities, getAllReferencePoints } from '../models/lookups.model.js';
import { FREE_SLOT_LIMIT, countFreeRegistrations } from '../models/registrations.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getListingTypes = asyncHandler(async (req, res) => {
    res.json(await getAllListingTypes());
});

export const getAmenities = asyncHandler(async (req, res) => {
    res.json(await getAllAmenities());
});

export const getReferencePoints = asyncHandler(async (req, res) => {
    res.json(await getAllReferencePoints());
});

export const getFreeSlots = asyncHandler(async (req, res) => {
    const used = await countFreeRegistrations();

    res.json({
        limit: FREE_SLOT_LIMIT,
        used,
        remaining: Math.max(0, FREE_SLOT_LIMIT - used)
    });
});