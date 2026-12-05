import pool from '../config/db.js';

export async function getLandlordSummary(ownerId) {
    const query = `
        SELECT
            (SELECT COUNT(*)::int FROM properties WHERE owner_id = $1) AS property_count,
            (SELECT COUNT(*)::int FROM properties WHERE owner_id = $1 AND is_verified = TRUE) AS verified_count,
            (
                SELECT COUNT(*)::int FROM listings
                JOIN properties ON properties.id = listings.property_id
                WHERE properties.owner_id = $1
            ) AS listing_count,
            (
                SELECT COUNT(*)::int FROM listings
                JOIN properties ON properties.id = listings.property_id
                WHERE properties.owner_id = $1 AND listings.status = 'vacant'
            ) AS vacant_count,
            (
                SELECT COUNT(*)::int FROM listings
                JOIN properties ON properties.id = listings.property_id
                WHERE properties.owner_id = $1 AND listings.status = 'occupied'
            ) AS occupied_count,
            (
                SELECT ROUND(AVG(reviews.rating), 1)::float FROM reviews
                JOIN properties ON properties.id = reviews.property_id
                WHERE properties.owner_id = $1
            ) AS avg_rating
    `;

    const result = await pool.query(query, [ownerId]);
    return result.rows[0];
}

export async function getTenantSummary(userId) {
    const query = `
        SELECT
            (SELECT COUNT(*)::int FROM saved_listings WHERE user_id = $1) AS saved_count,
            (SELECT COUNT(*)::int FROM reviews WHERE user_id = $1) AS review_count
    `;

    const result = await pool.query(query, [userId]);
    return result.rows[0];
}