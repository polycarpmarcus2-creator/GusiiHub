import pool from '../config/db.js';

export async function getAllListings() {
    const query = `
        SELECT
            listings.id,
            listings.title,
            listings.rent_amount::float AS rent_amount,
            listings.status,
            listing_types.name AS house_type,
            properties.name AS property_name,
            properties.area
        FROM listings
        JOIN properties ON properties.id = listings.property_id
        JOIN listing_types ON listing_types.id = listings.listing_type_id
        ORDER BY
            CASE WHEN listings.status = 'vacant' THEN 0 ELSE 1 END,
            listings.created_at DESC
    `;

    const result = await pool.query(query);
    return result.rows;
}