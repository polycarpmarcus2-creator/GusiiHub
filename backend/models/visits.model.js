import pool from '../config/db.js';

export async function createVisit(propertyId, visitedBy, gpsMatches, result, notes) {
    const query = `
        INSERT INTO verification_visits (property_id, visited_by, gps_matches, result, notes)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, property_id, visited_by, visit_date, gps_matches, result, notes, created_at
    `;

    const values = [propertyId, visitedBy, gpsMatches, result, notes];
    const queryResult = await pool.query(query, values);
    return queryResult.rows[0];
}

export async function getLatestVisit(propertyId) {
    const query = `
        SELECT id, visited_by, visit_date, gps_matches, result, notes, created_at
        FROM verification_visits
        WHERE property_id = $1
        ORDER BY created_at DESC, id DESC
        LIMIT 1
    `;

    const result = await pool.query(query, [propertyId]);
    return result.rows[0];
}