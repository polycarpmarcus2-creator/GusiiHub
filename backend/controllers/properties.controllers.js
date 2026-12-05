import { createProperty, updateProperty, deleteProperty, getPublicPropertyById } from '../models/properties.model.js';
import { getListingsByPropertyId } from '../models/listings.model.js';
import { getPropertyPhotos } from '../models/photos.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toNumber, toPositiveInteger, cleanText, isTextOrNull } from '../utils/parse.js';

function readGps(latitude, longitude) {
    const lat = toNumber(latitude);
    const lng = toNumber(longitude);

    if (lat === null || lng === null) {
        return { error: 'latitude and longitude are required and must be numbers' };
    }

    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        return { error: 'latitude must be -90 to 90 and longitude -180 to 180' };
    }

    return { lat, lng };
}

export const getProperty = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);

    if (id === null) {
        return res.status(400).json({ error: 'Property id must be a positive number' });
    }

    const property = await getPublicPropertyById(id);

    if (!property) {
        return res.status(404).json({ error: 'Property not found' });
    }

    const listings = await getListingsByPropertyId(id);
    const photos = await getPropertyPhotos(id);

    res.json({ ...property, photos, listings });
});

export const addProperty = asyncHandler(async (req, res) => {
    const { name, description, area, latitude, longitude, caretaker_name, caretaker_phone } = req.body || {};

    if (typeof name !== 'string' || name.trim() === '') {
        return res.status(400).json({ error: 'Property name is required and must be text' });
    }

    const gps = readGps(latitude, longitude);

    if (gps.error) {
        return res.status(400).json({ error: gps.error });
    }

    const property = await createProperty(
        req.user.id,
        name.trim(),
        cleanText(description),
        cleanText(area),
        gps.lat,
        gps.lng,
        cleanText(caretaker_name),
        cleanText(caretaker_phone)
    );

    res.status(201).json({ property });
});

export const editProperty = asyncHandler(async (req, res) => {
    const body = req.body || {};
    const changes = {};

    if (body.name !== undefined) {
        if (typeof body.name !== 'string' || body.name.trim() === '') {
            return res.status(400).json({ error: 'Property name must be text and not empty' });
        }
        changes.name = body.name.trim();
    }

    const textFields = [
        ['description', 'description'],
        ['area', 'area'],
        ['caretaker_name', 'caretakerName'],
        ['caretaker_phone', 'caretakerPhone']
    ];

    for (const [field, key] of textFields) {
        if (body[field] === undefined) continue;

        if (!isTextOrNull(body[field])) {
            return res.status(400).json({ error: `${field} must be text` });
        }
        changes[key] = cleanText(body[field]);
    }

    if (body.latitude !== undefined || body.longitude !== undefined) {
        if (body.latitude === undefined || body.longitude === undefined) {
            return res.status(400).json({ error: 'Send latitude and longitude together' });
        }

        const gps = readGps(body.latitude, body.longitude);

        if (gps.error) {
            return res.status(400).json({ error: gps.error });
        }

        changes.latitude = gps.lat;
        changes.longitude = gps.lng;
    }

    if (Object.keys(changes).length === 0) {
        return res.status(400).json({ error: 'Send at least one field to change' });
    }

    const property = await updateProperty(req.property.id, changes);

    res.json({ property });
});

export const removeProperty = asyncHandler(async (req, res) => {
    await deleteProperty(req.property.id);
    res.status(204).send();
});


export const listPropertyListings = asyncHandler(async (req, res) => {
    res.json(await getListingsByPropertyId(req.property.id));
});