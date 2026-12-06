import pool from '../config/db.js';

export async function getSavedListings(userId, limit, offset) {
    const query = `
        SELECT
            listings.id,
            listings.title,
            listings.rent_amount::float AS rent_amount,
            listings.status,
            listing_types.name AS house_type,
            properties.name AS property_name,
            properties.area,
            saved_listings.saved_at,
            (
                SELECT image_url FROM photos
                WHERE photos.listing_id = listings.id
                   OR (
                        photos.property_id = listings.property_id
                        AND (
                            photos.listing_type_id = listings.listing_type_id
                            OR (photos.listing_type_id IS NULL AND photos.photo_type = 'exterior')
                        )
                   )
                ORDER BY
                    CASE
                        WHEN photos.listing_id = listings.id THEN 2
                        WHEN photos.listing_type_id = listings.listing_type_id THEN 1
                        ELSE 0
                    END,
                    photos.id
                LIMIT 1
            ) AS cover_photo,
            COUNT(*) OVER()::int AS total_count
        FROM saved_listings
        JOIN listings ON listings.id = saved_listings.listing_id
        JOIN properties ON properties.id = listings.property_id
        JOIN listing_types ON listing_types.id = listings.listing_type_id
        WHERE saved_listings.user_id = $1 AND properties.is_verified = TRUE
        ORDER BY saved_listings.saved_at DESC
        LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(query, [userId, limit, offset]);

    const total = result.rows.length > 0 ? result.rows[0].total_count : 0;
    const data = result.rows.map(({ total_count, ...row }) => row);

    return { data, total };
}

export async function saveListing(userId, listingId) {
    const query = `
        INSERT INTO saved_listings (user_id, listing_id)
        VALUES ($1, $2)
        ON CONFLICT DO NOTHING
        RETURNING listing_id
    `;

    const result = await pool.query(query, [userId, listingId]);
    return result.rows[0];
}

export async function unsaveListing(userId, listingId) {
    const query = `
        DELETE FROM saved_listings
        WHERE user_id = $1 AND listing_id = $2
        RETURNING listing_id
    `;

    const result = await pool.query(query, [userId, listingId]);
    return result.rows[0];
}