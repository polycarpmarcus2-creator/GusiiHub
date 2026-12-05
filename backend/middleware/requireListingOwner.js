import { findListingWithOwner } from '../models/listings.model.js';

export async function requireListingOwner(req, res, next) {
    try {
        const listingId = Number(req.params.id);

        if (!Number.isInteger(listingId) || listingId < 1) {
            return res.status(400).json({ error: 'Listing id must be a positive number' });
        }

        const listing = await findListingWithOwner(listingId);

        if (!listing) {
            return res.status(404).json({ error: 'Listing not found' });
        }

        if (req.user.role !== 'admin' && listing.owner_id !== req.user.id) {
            return res.status(403).json({ error: 'You do not own this listing' });
        }

        req.listing = listing;
        next();
    } catch (error) {
        console.log('Error checking listing ownership:', error.message);
        res.status(500).json({ error: 'Could not verify listing ownership' });
    }
}