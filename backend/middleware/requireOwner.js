import { getPropertyById } from '../models/properties.model.js';

export async function requirePropertyOwner(req, res, next) {
    try {
        const propertyId = Number(req.params.id);

        if (!Number.isInteger(propertyId) || propertyId < 1) {
            return res.status(400).json({ error: 'Property id must be a positive number' });
        }

        
        const property = await getPropertyById(propertyId);

        if (!property) {
            return res.status(404).json({ error: 'Property not found' });
        }

        if (req.user.role !== 'admin' && property.owner_id !== req.user.id) {
            return res.status(403).json({ error: 'You do not own this property' });
        }

        // Step 4 (was missing): pass it on
        req.property = property;
        next();
    } catch (error) {
        console.log('Error checking property ownership:', error.message);
        res.status(500).json({ error: 'Could not verify property ownership' });
    }
}