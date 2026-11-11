import pool from '../config/db.js';

export async function getAllListingTypes() {
    const query = `
        SELECT id, name, category
        FROM listing_types
        ORDER BY id
    `;

    const result = await pool.query(query);
    return result.rows;
}