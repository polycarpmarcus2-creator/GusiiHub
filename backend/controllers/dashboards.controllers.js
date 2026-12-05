import { getLandlordSummary, getTenantSummary } from '../models/dashboards.model.js';
import { getPropertiesByOwner } from '../models/properties.model.js';
import { getPreferences } from '../models/preferences.model.js';
import { getReferencePointById } from '../models/lookups.model.js';
import { getAllListings } from '../models/listings.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const landlordDashboard = asyncHandler(async (req, res) => {
    const summary = await getLandlordSummary(req.user.id);
    const properties = await getPropertiesByOwner(req.user.id);

    res.json({ summary, properties });
});

export const landlordProperties = asyncHandler(async (req, res) => {
    const properties = await getPropertiesByOwner(req.user.id);

    res.json(properties);
});

export const tenantDashboard = asyncHandler(async (req, res) => {
    const summary = await getTenantSummary(req.user.id);
    const preferences = await getPreferences(req.user.id);

    let matches = [];

    if (preferences) {
        const filters = { status: 'vacant', page: 1, limit: 5 };

        if (preferences.max_rent !== null) {
            filters.maxRent = preferences.max_rent;
        }

        if (preferences.preferred_type_id !== null) {
            filters.typeId = preferences.preferred_type_id;
        }

        if (preferences.reference_point_id !== null) {
            const refPoint = await getReferencePointById(preferences.reference_point_id);

            if (refPoint) {
                filters.refPoint = refPoint;
                filters.sort = 'distance';

                if (preferences.max_distance_km !== null) {
                    filters.maxDistanceKm = preferences.max_distance_km;
                }
            }
        }

        const result = await getAllListings(filters);
        matches = result.data;
    }

    res.json({ summary, matches });
});