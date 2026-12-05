import {
    getAllListings, getListingById, getListingContact as fetchListingContact,
    createListing, updateListingStatus, updateListing, deleteListing,
    getListingAmenities, setListingAmenities
} from '../models/listings.model.js';
import { getListingPhotos } from '../models/photos.model.js';
import { getAllAmenities, getReferencePointById } from '../models/lookups.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toPositiveInteger, toNonNegativeNumber, getPaging, cleanText, isTextOrNull } from '../utils/parse.js';

function parseAmenityIds(value) {
    if (value === undefined) {
        return { ids: undefined };
    }

    if (!Array.isArray(value)) {
        return { error: 'amenity_ids must be a list of numbers' };
    }

    const ids = value.map((id) => toPositiveInteger(id));

    if (ids.includes(null)) {
        return { error: 'amenity_ids must be a list of positive whole numbers' };
    }

    return { ids: [...new Set(ids)] };
}

async function amenitiesExist(amenityIds) {
    const known = await getAllAmenities();
    const knownIds = known.map((amenity) => amenity.id);

    return amenityIds.every((id) => knownIds.includes(id));
}

function validateListingFields(body, isCreate) {
    const changes = {};
    const { listing_type_id, title, description, rent_amount, water_included, electricity_included } = body;

    if (isCreate || title !== undefined) {
        if (typeof title !== 'string' || title.trim() === '') {
            return { error: 'Title is required and must be text' };
        }
        changes.title = title.trim();
    }

    if (isCreate || listing_type_id !== undefined) {
        const typeId = toPositiveInteger(listing_type_id);

        if (typeId === null) {
            return { error: 'listing_type_id must be a positive whole number' };
        }
        changes.listingTypeId = typeId;
    }

    if (isCreate || rent_amount !== undefined) {
        const rent = toNonNegativeNumber(rent_amount);

        if (rent === null) {
            return { error: 'rent_amount is required and must be a number of 0 or more' };
        }
        changes.rentAmount = rent;
    }

    if (description !== undefined) {
        if (!isTextOrNull(description)) {
            return { error: 'Description must be text' };
        }
        changes.description = cleanText(description);
    }

    if (water_included !== undefined) {
        if (typeof water_included !== 'boolean') {
            return { error: 'water_included must be true or false' };
        }
        changes.waterIncluded = water_included;
    }

    if (electricity_included !== undefined) {
        if (typeof electricity_included !== 'boolean') {
            return { error: 'electricity_included must be true or false' };
        }
        changes.electricityIncluded = electricity_included;
    }

    const costFields = [['water_cost', 'waterCost'], ['electricity_cost', 'electricityCost']];

    for (const [field, key] of costFields) {
        const value = body[field];

        if (value === undefined) continue;

        if (value === null || value === '') {
            changes[key] = null;
            continue;
        }

        const cost = toNonNegativeNumber(value);

        if (cost === null) {
            return { error: `${field} must be a number of 0 or more` };
        }
        changes[key] = cost;
    }

    return { changes };
}

export const getListings = asyncHandler(async (req, res) => {
    const filters = {};
    const { min_rent, max_rent, type_id, status, area, amenity_ids, ref_point_id, max_distance_km, sort } = req.query;

    if (min_rent !== undefined) {
        filters.minRent = toNonNegativeNumber(min_rent);

        if (filters.minRent === null) {
            return res.status(400).json({ error: 'min_rent must be a number of 0 or more' });
        }
    }

    if (max_rent !== undefined) {
        filters.maxRent = toNonNegativeNumber(max_rent);

        if (filters.maxRent === null) {
            return res.status(400).json({ error: 'max_rent must be a number of 0 or more' });
        }
    }

    if (type_id !== undefined) {
        filters.typeId = toPositiveInteger(type_id);

        if (filters.typeId === null) {
            return res.status(400).json({ error: 'type_id must be a positive whole number' });
        }
    }

    if (status !== undefined) {
        if (status !== 'vacant' && status !== 'occupied') {
            return res.status(400).json({ error: 'status must be vacant or occupied' });
        }
        filters.status = status;
    }

    if (area !== undefined) {
        const cleanArea = cleanText(area);

        if (cleanArea !== null) {
            filters.area = cleanArea;
        }
    }

    if (amenity_ids !== undefined) {
        const ids = String(amenity_ids).split(',').map((id) => toPositiveInteger(id.trim()));

        if (ids.includes(null)) {
            return res.status(400).json({ error: 'amenity_ids must be numbers separated by commas' });
        }
        filters.amenityIds = [...new Set(ids)];
    }

    if (ref_point_id !== undefined) {
        const refId = toPositiveInteger(ref_point_id);

        if (refId === null) {
            return res.status(400).json({ error: 'ref_point_id must be a positive whole number' });
        }

        const refPoint = await getReferencePointById(refId);

        if (!refPoint) {
            return res.status(400).json({ error: 'That reference point does not exist' });
        }
        filters.refPoint = refPoint;
    }

    if (max_distance_km !== undefined) {
        if (!filters.refPoint) {
            return res.status(400).json({ error: 'max_distance_km needs a ref_point_id' });
        }

        filters.maxDistanceKm = toNonNegativeNumber(max_distance_km);

        if (filters.maxDistanceKm === null) {
            return res.status(400).json({ error: 'max_distance_km must be a number of 0 or more' });
        }
    }

    if (sort !== undefined) {
        const allowedSorts = ['newest', 'rent_asc', 'rent_desc', 'distance'];

        if (!allowedSorts.includes(sort)) {
            return res.status(400).json({ error: 'sort must be newest, rent_asc, rent_desc or distance' });
        }

        if (sort === 'distance' && !filters.refPoint) {
            return res.status(400).json({ error: 'sort=distance needs a ref_point_id' });
        }
        filters.sort = sort;
    }

    const paging = getPaging(req.query);

    if (!paging) {
        return res.status(400).json({ error: 'page and limit must be positive whole numbers' });
    }

    filters.page = paging.page;
    filters.limit = paging.limit;

    const { data, total } = await getAllListings(filters);

    res.json({ data, page: paging.page, limit: paging.limit, total });
});

export const getListing = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);

    if (id === null) {
        return res.status(400).json({ error: 'Listing id must be a positive number' });
    }

    const listing = await getListingById(id);

    if (!listing) {
        return res.status(404).json({ error: 'Listing not found' });
    }

    const photos = await getListingPhotos(id);
    const amenities = await getListingAmenities(id);

    res.json({ ...listing, photos, amenities });
});

export const getListingContact = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);

    if (id === null) {
        return res.status(400).json({ error: 'Listing id must be a positive number' });
    }

    const contact = await fetchListingContact(id);

    if (!contact) {
        return res.status(404).json({ error: 'Listing not found' });
    }

    res.json(contact);
});

export const addListing = asyncHandler(async (req, res) => {
    const body = req.body || {};

    const { error, changes } = validateListingFields(body, true);

    if (error) {
        return res.status(400).json({ error });
    }

    const amenities = parseAmenityIds(body.amenity_ids);

    if (amenities.error) {
        return res.status(400).json({ error: amenities.error });
    }

    if (amenities.ids && !(await amenitiesExist(amenities.ids))) {
        return res.status(400).json({ error: 'One of the amenities does not exist' });
    }

    let listing;

    try {
        listing = await createListing(
            req.property.id,
            changes.listingTypeId,
            changes.title,
            changes.description ?? null,
            changes.rentAmount,
            changes.waterIncluded ?? false,
            changes.waterCost ?? null,
            changes.electricityIncluded ?? false,
            changes.electricityCost ?? null
        );
    } catch (dbError) {
        if (dbError.code === '23503') {
            return res.status(400).json({ error: 'That house type does not exist' });
        }
        throw dbError;
    }

    if (amenities.ids && amenities.ids.length > 0) {
        await setListingAmenities(listing.id, amenities.ids);
    }

    res.status(201).json({ listing });
});

export const changeListingStatus = asyncHandler(async (req, res) => {
    const { status } = req.body || {};

    if (status !== 'vacant' && status !== 'occupied') {
        return res.status(400).json({ error: 'status must be vacant or occupied' });
    }

    const listing = await updateListingStatus(req.listing.id, status);

    res.json({ listing });
});

export const editListing = asyncHandler(async (req, res) => {
    const body = req.body || {};

    const { error, changes } = validateListingFields(body, false);

    if (error) {
        return res.status(400).json({ error });
    }

    const amenities = parseAmenityIds(body.amenity_ids);

    if (amenities.error) {
        return res.status(400).json({ error: amenities.error });
    }

    if (Object.keys(changes).length === 0 && amenities.ids === undefined) {
        return res.status(400).json({ error: 'Send at least one field to change' });
    }

    if (amenities.ids && !(await amenitiesExist(amenities.ids))) {
        return res.status(400).json({ error: 'One of the amenities does not exist' });
    }

    let listing;

    try {
        listing = await updateListing(req.listing.id, changes);
    } catch (dbError) {
        if (dbError.code === '23503') {
            return res.status(400).json({ error: 'That house type does not exist' });
        }
        throw dbError;
    }

    if (amenities.ids !== undefined) {
        await setListingAmenities(req.listing.id, amenities.ids);
    }

    res.json({ listing });
});

export const removeListing = asyncHandler(async (req, res) => {
    await deleteListing(req.listing.id);
    res.status(204).send();
});