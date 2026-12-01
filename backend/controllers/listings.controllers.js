import { getAllListings, getListingById } from '../models/listings.model.js';


export async function getListings(req, res) {
    try {
        const filters = {};

        if (req.query.max_rent !== undefined) {
            const maxRent = Number(req.query.max_rent);

            if (req.query.max_rent === '' || Number.isNaN(maxRent) || maxRent < 0) {
                return res.status(400).json({ error: 'max_rent must be a number of 0 or more' });
            }

            filters.maxRent = maxRent;
        }


        
        if (req.query.min_rent !== undefined) {
            const minRent = Number(req.query.min_rent);

            if (req.query.min_rent === '' || Number.isNaN(minRent) || minRent < 0) {
                return res.status(400).json({ error: 'max_rent must be a number of 0 or more' });
            }

            filters.minRent = minRent;
        }


        const listings = await getAllListings(filters);
        res.json(listings);
    } catch (error) {
        console.log('Error fetching listings:', error.message);
        res.status(500).json({ error: 'Could not fetch listings' });
    }
}



export async function getListing(req, res) {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({ error: 'Listing id must be a positive number' });
        }

        const listing = await getListingById(id);

        if (!listing) {
            return res.status(404).json({ error: 'Listing not found' });
        }

        res.json(listing);
    } catch (error) {
        console.log('Error fetching listing:', error.message);
        res.status(500).json({ error: 'Could not fetch listing' });
    }
}
