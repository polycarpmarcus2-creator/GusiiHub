import pool from '../config/db.js';

export async function createPhoto(listingId, propertyId, listingTypeId, imageUrl, photoType, storageId) {
    const query = `
        INSERT INTO photos (listing_id, property_id, listing_type_id, image_url, photo_type, storage_id)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, listing_id, property_id, image_url, photo_type, created_at
    `;

    const values = [listingId, propertyId, listingTypeId, imageUrl, photoType, storageId];
    const result = await pool.query(query, values);
    return result.rows[0];
}

export async function countListingPhotos(listingId) {
    const query = `SELECT COUNT(*)::int AS total FROM photos WHERE listing_id = $1`;
    const result = await pool.query(query, [listingId]);
    return result.rows[0].total;
}

export async function countPropertyPhotos(propertyId, listingTypeId = null) {
    const query = `
        SELECT COUNT(*)::int AS total
        FROM photos
        WHERE property_id = $1
          AND listing_type_id IS NOT DISTINCT FROM $2
    `;
    const result = await pool.query(query, [propertyId, listingTypeId]);
    return result.rows[0].total;
}

export async function getListingPhotos(listingId) {
    const query = `
        SELECT id, image_url, photo_type
        FROM photos
        WHERE photos.listing_id = $1
           OR EXISTS (
                SELECT 1
                FROM listings
                WHERE listings.id = $1
                  AND photos.property_id = listings.property_id
                  AND (
                      photos.listing_type_id = listings.listing_type_id
                      OR (photos.listing_type_id IS NULL AND photos.photo_type = 'exterior')
                  )
           )
        ORDER BY
            CASE
                WHEN photos.listing_id IS NULL
                 AND photos.property_id IS NOT NULL
                 AND photos.listing_type_id IS NULL THEN 0
                WHEN photos.listing_type_id IS NOT NULL THEN 1
                ELSE 2
            END,
            photos.id
    `;

    const result = await pool.query(query, [listingId]);
    return result.rows;
}

export async function getPropertyPhotos(propertyId) {
    const query = `
        SELECT id, image_url, photo_type, listing_type_id
        FROM photos
        WHERE property_id = $1
        ORDER BY id
    `;

    const result = await pool.query(query, [propertyId]);
    return result.rows;
}

export async function findPhotoWithOwner(id) {
    const query = `
        SELECT
            photos.id,
            photos.image_url,
            photos.storage_id,
            COALESCE(listing_property.owner_id, direct_property.owner_id) AS owner_id
        FROM photos
        LEFT JOIN listings ON listings.id = photos.listing_id
        LEFT JOIN properties AS listing_property ON listing_property.id = listings.property_id
        LEFT JOIN properties AS direct_property ON direct_property.id = photos.property_id
        WHERE photos.id = $1
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}

export async function deletePhoto(id) {
    const query = `
        DELETE FROM photos
        WHERE id = $1
        RETURNING id, storage_id
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}