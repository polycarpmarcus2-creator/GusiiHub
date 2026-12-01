import { createProperty } from '../models/properties.model.js';

export async function addProperty(req, res) {
    try {
        const { name, description, area, latitude, longitude, caretaker_name, caretaker_phone } = req.body || {};

        if (typeof name !== 'string' || name.trim() === '') {
            return res.status(400).json({ error: 'Property name is required and must be text' });
        }

        const cleanName = name.trim();

        const latitudeMissing = latitude === undefined || latitude === null || latitude === '';
        const longitudeMissing = longitude === undefined || longitude === null || longitude === '';

        if (latitudeMissing || longitudeMissing) {
            return res.status(400).json({ error: 'latitude and longitude are required' });
        }

        const lat = Number(latitude);
        const lng = Number(longitude);

        if (Number.isNaN(lat) || Number.isNaN(lng)) {
            return res.status(400).json({ error: 'latitude and longitude must be numbers' });
        }

        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
            return res.status(400).json({ error: 'latitude must be -90 to 90 and longitude -180 to 180' });
        }

        const property = await createProperty(
            req.user.id,
            cleanName,
            description || null,
            area || null,
            lat,
            lng,
            caretaker_name || null,
            caretaker_phone || null
        );

        res.status(201).json({ property });
    } catch (error) {
        console.log('Error adding property:', error.message);
        res.status(500).json({ error: 'Could not add property' });
    }
}