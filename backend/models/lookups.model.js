import pool from '../config/db.js';

export async function getListingTypeById(id) {
    const result = await pool.query(
        'SELECT id, name, category FROM listing_types WHERE id = $1',
        [id]
    );
    return result.rows[0];
}

export async function getAllListingTypes() {
    const query = `
        SELECT id, name, category
        FROM listing_types
        ORDER BY id
    `;

    const result = await pool.query(query);
    return result.rows;
}

export async function getAllAmenities() {
    const query = `
        SELECT id, name
        FROM amenities
        ORDER BY name
    `;

    const result = await pool.query(query);
    return result.rows;
}

export async function getAllReferencePoints() {
    const query = `
        SELECT id, name, latitude::float AS latitude, longitude::float AS longitude
        FROM reference_points
        ORDER BY id
    `;

    const result = await pool.query(query);
    return result.rows;
}

export async function getReferencePointById(id) {
    const query = `
        SELECT id, name, latitude::float AS latitude, longitude::float AS longitude
        FROM reference_points
        WHERE id = $1
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}