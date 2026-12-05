import pool from '../config/db.js';

export async function getPreferences(userId) {
    const query = `
        SELECT
            max_rent::float AS max_rent,
            preferred_type_id,
            reference_point_id,
            max_distance_km::float AS max_distance_km
        FROM user_preferences
        WHERE user_id = $1
    `;

    const result = await pool.query(query, [userId]);
    return result.rows[0];
}

export async function savePreferences(userId, maxRent, preferredTypeId, referencePointId, maxDistanceKm) {
    const query = `
        INSERT INTO user_preferences (user_id, max_rent, preferred_type_id, reference_point_id, max_distance_km)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (user_id) DO UPDATE SET
            max_rent = EXCLUDED.max_rent,
            preferred_type_id = EXCLUDED.preferred_type_id,
            reference_point_id = EXCLUDED.reference_point_id,
            max_distance_km = EXCLUDED.max_distance_km,
            updated_at = NOW()
        RETURNING
            max_rent::float AS max_rent,
            preferred_type_id,
            reference_point_id,
            max_distance_km::float AS max_distance_km
    `;

    const values = [userId, maxRent, preferredTypeId, referencePointId, maxDistanceKm];
    const result = await pool.query(query, values);
    return result.rows[0];
}