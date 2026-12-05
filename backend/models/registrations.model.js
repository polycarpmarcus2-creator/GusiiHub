import pool from '../config/db.js';

export const FREE_SLOT_LIMIT = 50;

export async function countFreeRegistrations() {
    const query = `SELECT COUNT(*)::int AS used FROM registration_payments WHERE is_free = TRUE`;
    const result = await pool.query(query);
    return result.rows[0].used;
}

export async function findRegistration(propertyId) {
    const query = `
        SELECT id, property_id, is_free, paid_on
        FROM registration_payments
        WHERE property_id = $1
    `;

    const result = await pool.query(query, [propertyId]);
    return result.rows[0];
}

export async function createRegistration(propertyId, amount, method, isFree, recordedBy) {
    const query = `
        INSERT INTO registration_payments (property_id, amount, method, is_free, recorded_by)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, property_id, amount::float AS amount, method, is_free, paid_on
    `;

    const result = await pool.query(query, [propertyId, amount, method, isFree, recordedBy]);
    return result.rows[0];
}