import pool from '../config/db.js';

export async function getRentStats(area, typeId) {
    const conditions = ['properties.is_verified = TRUE'];
    const values = [];

    if (area !== undefined) {
        values.push(`%${area}%`);
        conditions.push(`properties.area ILIKE $${values.length}`);
    }

    if (typeId !== undefined) {
        values.push(typeId);
        conditions.push(`listings.listing_type_id = $${values.length}`);
    }

    const query = `
        SELECT
            properties.area,
            listing_types.name AS house_type,
            ROUND(AVG(listings.rent_amount), 0)::float AS avg_rent,
            MIN(listings.rent_amount)::float AS min_rent,
            MAX(listings.rent_amount)::float AS max_rent,
            COUNT(*)::int AS listing_count
        FROM listings
        JOIN properties ON properties.id = listings.property_id
        JOIN listing_types ON listing_types.id = listings.listing_type_id
        WHERE ${conditions.join(' AND ')}
        GROUP BY properties.area, listing_types.name
        ORDER BY properties.area, listing_types.name
    `;

    const result = await pool.query(query, values);
    return result.rows;
}