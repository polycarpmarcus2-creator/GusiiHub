import pool from '../config/db.js';

export async function createProperty(ownerId, name, description, area, latitude, longitude, caretakerName, caretakerPhone) {
    const query = `
        INSERT INTO properties (owner_id, name, description, area, latitude, longitude, caretaker_name, caretaker_phone)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING
            id, owner_id, name, description, area,
            latitude::float AS latitude,
            longitude::float AS longitude,
            caretaker_name, caretaker_phone, is_verified, created_at
    `;

    const values = [ownerId, name, description, area, latitude, longitude, caretakerName, caretakerPhone];
    const result = await pool.query(query, values);
    return result.rows[0];
}



export async function getPropertyById(id) {
    const query = `
        SELECT
            id, owner_id, name, description, area,
            latitude::float AS latitude,
            longitude::float AS longitude,
            caretaker_name, is_verified, created_at
        FROM properties
        WHERE id = $1
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}