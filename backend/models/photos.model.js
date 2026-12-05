import pool from '../config/db.js';

export async function createPhoto(listingId, propertyId, imageUrl, photoType, storageId) {
    const query = `
        INSERT INTO photos (listing_id, property_id, image_url, photo_type, storage_id)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, listing_id, property_id, image_url, photo_type, created_at
    `;

    const values = [listingId, propertyId, imageUrl, photoType, storageId];
    const result = await pool.query(query, values);
    return result.rows[0];
}

export async function countListingPhotos(listingId) {
    const query = `SELECT COUNT(*)::int AS total FROM photos WHERE listing_id = $1`;
    const result = await pool.query(query, [listingId]);
    return result.rows[0].total;
}

export async function countPropertyPhotos(propertyId) {
    const query = `SELECT COUNT(*)::int AS total FROM photos WHERE property_id = $1`;
    const result = await pool.query(query, [propertyId]);
    return result.rows[0].total;
}

export async function getListingPhotos(listingId) {
    const query = `
        SELECT id, image_url, photo_type
        FROM photos
        WHERE listing_id = $1
        ORDER BY id
    `;

    const result = await pool.query(query, [listingId]);
    return result.rows;
}

export async function getPropertyPhotos(propertyId) {
    const query = `
        SELECT id, image_url, photo_type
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