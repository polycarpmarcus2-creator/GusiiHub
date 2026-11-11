import { getAllListingTypes } from '../models/lookups.model.js';

export async function getListingTypes(req, res) {
    try {
        const listingTypes = await getAllListingTypes();
        res.json(listingTypes);
    } catch (error) {
        console.log('Error fetching listing types:', error.message);
        res.status(500).json({ error: 'Could not fetch listing types' });
    }
}nhjnhnh