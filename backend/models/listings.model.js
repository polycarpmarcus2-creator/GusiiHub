import pool from '../config/db.js';

function distanceSql(latSlot, lngSlot) {
    return `
        6371 * acos(LEAST(1, GREATEST(-1,
            cos(radians($${latSlot}::float)) * cos(radians(properties.latitude::float))
            * cos(radians(properties.longitude::float) - radians($${lngSlot}::float))
            + sin(radians($${latSlot}::float)) * sin(radians(properties.latitude::float))
        )))
    `;
}

export async function getAllListings(filters = {}) {
    const conditions = ['properties.is_verified = TRUE'];
    const values = [];

    if (filters.minRent !== undefined) {
        values.push(filters.minRent);
        conditions.push(`listings.rent_amount >= $${values.length}`);
    }

    if (filters.maxRent !== undefined) {
        values.push(filters.maxRent);
        conditions.push(`listings.rent_amount <= $${values.length}`);
    }

    if (filters.typeId !== undefined) {
        values.push(filters.typeId);
        conditions.push(`listings.listing_type_id = $${values.length}`);
    }

    if (filters.status !== undefined) {
        values.push(filters.status);
        conditions.push(`listings.status = $${values.length}`);
    }

    if (filters.waterIncluded !== undefined) {
        values.push(filters.waterIncluded);
        conditions.push(`listings.water_included = $${values.length}`);
    }

    if (filters.electricityIncluded !== undefined) {
        values.push(filters.electricityIncluded);
        conditions.push(`listings.electricity_included = $${values.length}`);
    }

    if (filters.area !== undefined) {
        values.push(`%${filters.area}%`);
        conditions.push(`properties.area ILIKE $${values.length}`);
    }

    if (filters.amenityIds && filters.amenityIds.length > 0) {
        values.push(filters.amenityIds);
        const idsSlot = values.length;
        values.push(filters.amenityIds.length);
        const countSlot = values.length;

        conditions.push(`listings.id IN (
            SELECT listing_id FROM listing_amenities
            WHERE amenity_id = ANY($${idsSlot}::int[])
            GROUP BY listing_id
            HAVING COUNT(DISTINCT amenity_id) = $${countSlot}::int
        )`);
    }

    let distanceSelect = 'NULL::float AS distance_km';
    let distanceExpr = null;

    if (filters.refPoint) {
        values.push(filters.refPoint.latitude);
        const latSlot = values.length;
        values.push(filters.refPoint.longitude);
        const lngSlot = values.length;

        distanceExpr = distanceSql(latSlot, lngSlot);
        distanceSelect = `ROUND((${distanceExpr})::numeric, 2)::float AS distance_km`;

        if (filters.maxDistanceKm !== undefined) {
            values.push(filters.maxDistanceKm);
            conditions.push(`(${distanceExpr}) <= $${values.length}::float`);
        }
    }

    const sorts = {
        newest: 'listings.created_at DESC',
        rent_asc: 'listings.rent_amount ASC',
        rent_desc: 'listings.rent_amount DESC'
    };

    let sortSql = sorts[filters.sort] || sorts.newest;

    if (filters.sort === 'distance' && distanceExpr) {
        sortSql = `${distanceExpr} ASC`;
    }

    const limit = filters.limit || 20;
    const offset = ((filters.page || 1) - 1) * limit;

    values.push(limit);
    const limitSlot = values.length;
    values.push(offset);
    const offsetSlot = values.length;

    const query = `
        SELECT
            listings.id,
            listings.title,
            listings.rent_amount::float AS rent_amount,
            listings.status,
            listings.water_included,
            listings.electricity_included,
            listing_types.name AS house_type,
            properties.id AS property_id,
            properties.name AS property_name,
            properties.area,
            COALESCE((
                SELECT json_agg(amenities.name ORDER BY amenities.name)
                FROM listing_amenities
                JOIN amenities ON amenities.id = listing_amenities.amenity_id
                WHERE listing_amenities.listing_id = listings.id
            ), '[]'::json) AS amenities,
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
            (
                SELECT ROUND(AVG(reviews.rating), 1)::float FROM reviews
                WHERE reviews.property_id = properties.id
            ) AS avg_rating,
            ${distanceSelect},
            COUNT(*) OVER()::int AS total_count
        FROM listings
        JOIN properties ON properties.id = listings.property_id
        JOIN listing_types ON listing_types.id = listings.listing_type_id
        WHERE ${conditions.join(' AND ')}
        ORDER BY
            CASE WHEN listings.status = 'vacant' THEN 0 ELSE 1 END,
            ${sortSql}
        LIMIT $${limitSlot} OFFSET $${offsetSlot}
    `;

    const result = await pool.query(query, values);

    const total = result.rows.length > 0 ? result.rows[0].total_count : 0;
    const data = result.rows.map(({ total_count, ...row }) => row);

    return { data, total };
}

export async function getListingById(id) {
    const query = `
        SELECT
            listings.id,
            listings.title,
            listings.description,
            listings.rent_amount::float AS rent_amount,
            listings.status,
            listings.water_included,
            listings.water_cost::float AS water_cost,
            listings.electricity_included,
            listings.electricity_cost::float AS electricity_cost,
            listing_types.name AS house_type,
            properties.id AS property_id,
            properties.name AS property_name,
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
        FROM listings
        JOIN properties ON properties.id = listings.property_id
        JOIN listing_types ON listing_types.id = listings.listing_type_id
        WHERE listings.id = $1 AND properties.is_verified = TRUE
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}

export async function getListingsByPropertyId(propertyId) {
    const query = `
        SELECT
            listings.id,
            listings.title,
            listings.rent_amount::float AS rent_amount,
            listings.status,
            listings.listing_type_id,
            listing_types.name AS house_type,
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
            ) AS cover_photo
        FROM listings
        JOIN listing_types ON listing_types.id = listings.listing_type_id
        WHERE listings.property_id = $1
        ORDER BY
            CASE WHEN listings.status = 'vacant' THEN 0 ELSE 1 END,
            listings.created_at DESC
    `;

    const result = await pool.query(query, [propertyId]);
    return result.rows;
}

export async function getListingContact(id) {
    const query = `
        SELECT
            listings.id,
            users.full_name AS landlord_name,
            users.phone AS landlord_phone,
            properties.caretaker_name,
            properties.caretaker_phone
        FROM listings
        JOIN properties ON properties.id = listings.property_id
        JOIN users ON users.id = properties.owner_id
        WHERE listings.id = $1 AND properties.is_verified = TRUE
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}

export async function findListingWithOwner(id) {
    const query = `
        SELECT
            listings.id,
            listings.property_id,
            listings.status,
            properties.owner_id AS owner_id
        FROM listings
        JOIN properties ON properties.id = listings.property_id
        WHERE listings.id = $1
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}

export async function createListing(propertyId, listingTypeId, title, description, rentAmount, waterIncluded, waterCost, electricityIncluded, electricityCost) {
    const query = `
        INSERT INTO listings (
            property_id, listing_type_id, title, description, rent_amount,
            water_included, water_cost, electricity_included, electricity_cost
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING
            id, property_id, listing_type_id, title, description, status,
            water_included, electricity_included, created_at,
            rent_amount::float AS rent_amount,
            water_cost::float AS water_cost,
            electricity_cost::float AS electricity_cost
    `;

    const values = [propertyId, listingTypeId, title, description, rentAmount, waterIncluded, waterCost, electricityIncluded, electricityCost];
    const result = await pool.query(query, values);
    return result.rows[0];
}

export async function updateListingStatus(id, status) {
    const query = `
        UPDATE listings
        SET status = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING id, status, updated_at
    `;

    const result = await pool.query(query, [status, id]);
    return result.rows[0];
}

export async function updateListing(id, changes) {
    const columnNames = {
        title: 'title',
        description: 'description',
        rentAmount: 'rent_amount',
        listingTypeId: 'listing_type_id',
        waterIncluded: 'water_included',
        waterCost: 'water_cost',
        electricityIncluded: 'electricity_included',
        electricityCost: 'electricity_cost'
    };

    const sets = [];
    const values = [];

    for (const [key, column] of Object.entries(columnNames)) {
        if (changes[key] !== undefined) {
            values.push(changes[key]);
            sets.push(`${column} = $${values.length}`);
        }
    }

    sets.push('updated_at = NOW()');
    values.push(id);

    const query = `
        UPDATE listings
        SET ${sets.join(', ')}
        WHERE id = $${values.length}
        RETURNING
            id, property_id, listing_type_id, title, description, status,
            water_included, electricity_included, updated_at,
            rent_amount::float AS rent_amount,
            water_cost::float AS water_cost,
            electricity_cost::float AS electricity_cost
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
}

export async function deleteListing(id) {
    const query = `
        DELETE FROM listings
        WHERE id = $1
        RETURNING id
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}

export async function getListingAmenities(listingId) {
    const query = `
        SELECT amenities.id, amenities.name
        FROM listing_amenities
        JOIN amenities ON amenities.id = listing_amenities.amenity_id
        WHERE listing_amenities.listing_id = $1
        ORDER BY amenities.name
    `;

    const result = await pool.query(query, [listingId]);
    return result.rows;
}

export async function setListingAmenities(listingId, amenityIds) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        await client.query('DELETE FROM listing_amenities WHERE listing_id = $1', [listingId]);

        if (amenityIds.length > 0) {
            await client.query(
                `INSERT INTO listing_amenities (listing_id, amenity_id)
                 SELECT $1::int, UNNEST($2::int[])
                 ON CONFLICT DO NOTHING`,
                [listingId, amenityIds]
            );
        }

        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}
