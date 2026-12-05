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
            caretaker_name, caretaker_phone, is_verified, created_at
        FROM properties
        WHERE id = $1
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}

export async function getPublicPropertyById(id) {
    const query = `
        SELECT
            properties.id,
            properties.name,
            properties.description,
            properties.area,
            properties.latitude::float AS latitude,
            properties.longitude::float AS longitude,
            (
                SELECT ROUND(AVG(reviews.rating), 1)::float FROM reviews
                WHERE reviews.property_id = properties.id
            ) AS avg_rating,
            (
                SELECT COUNT(*)::int FROM reviews
                WHERE reviews.property_id = properties.id
            ) AS review_count
        FROM properties
        WHERE properties.id = $1 AND properties.is_verified = TRUE
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}

export async function getPropertiesByOwner(ownerId) {
    const query = `
        SELECT
            properties.id,
            properties.name,
            properties.area,
            properties.is_verified,
            properties.verified_at,
            properties.created_at,
            (SELECT COUNT(*)::int FROM listings WHERE listings.property_id = properties.id) AS listing_count,
            (SELECT COUNT(*)::int FROM listings WHERE listings.property_id = properties.id AND listings.status = 'vacant') AS vacant_count,
            (SELECT ROUND(AVG(reviews.rating), 1)::float FROM reviews WHERE reviews.property_id = properties.id) AS avg_rating,
            (
                SELECT verification_visits.result FROM verification_visits
                WHERE verification_visits.property_id = properties.id
                ORDER BY verification_visits.created_at DESC, verification_visits.id DESC
                LIMIT 1
            ) AS last_visit_result,
            EXISTS (
                SELECT 1 FROM registration_payments WHERE registration_payments.property_id = properties.id
            ) AS is_registered
        FROM properties
        WHERE properties.owner_id = $1
        ORDER BY properties.created_at DESC
    `;

    const result = await pool.query(query, [ownerId]);
    return result.rows;
}

export async function updateProperty(id, changes) {
    const columnNames = {
        name: 'name',
        description: 'description',
        area: 'area',
        latitude: 'latitude',
        longitude: 'longitude',
        caretakerName: 'caretaker_name',
        caretakerPhone: 'caretaker_phone'
    };

    const sets = [];
    const values = [];

    for (const [key, column] of Object.entries(columnNames)) {
        if (changes[key] !== undefined) {
            values.push(changes[key]);
            sets.push(`${column} = $${values.length}`);
        }
    }

    // A new position must be checked again by an admin
    if (changes.latitude !== undefined || changes.longitude !== undefined) {
        sets.push('is_verified = FALSE');
        sets.push('verified_at = NULL');
    }

    values.push(id);

    const query = `
        UPDATE properties
        SET ${sets.join(', ')}
        WHERE id = $${values.length}
        RETURNING
            id, owner_id, name, description, area,
            latitude::float AS latitude,
            longitude::float AS longitude,
            caretaker_name, caretaker_phone, is_verified, verified_at, created_at
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
}

export async function deleteProperty(id) {
    const query = `
        DELETE FROM properties
        WHERE id = $1
        RETURNING id
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}

export async function getPendingProperties() {
    const query = `
        SELECT
            properties.id,
            properties.name,
            properties.area,
            properties.latitude::float AS latitude,
            properties.longitude::float AS longitude,
            properties.caretaker_name,
            properties.caretaker_phone,
            properties.created_at,
            users.full_name AS owner_name,
            users.email AS owner_email,
            users.phone AS owner_phone,
            (
                SELECT COUNT(*) FROM listings
                WHERE listings.property_id = properties.id
            )::int AS listing_count,
            (
                SELECT verification_visits.result FROM verification_visits
                WHERE verification_visits.property_id = properties.id
                ORDER BY verification_visits.created_at DESC, verification_visits.id DESC
                LIMIT 1
            ) AS last_visit_result
        FROM properties
        JOIN users ON users.id = properties.owner_id
        WHERE properties.is_verified = FALSE
        ORDER BY properties.created_at ASC
    `;

    const result = await pool.query(query);
    return result.rows;
}

export async function setPropertyVerified(id, isVerified) {
    const query = `
        UPDATE properties
        SET is_verified = $1::boolean,
            verified_at = CASE WHEN $1::boolean THEN NOW() ELSE NULL END
        WHERE id = $2
        RETURNING id, owner_id, name, area, is_verified, verified_at
    `;

    const result = await pool.query(query, [isVerified, id]);
    return result.rows[0];
}