
import pool from '../config/db.js';

export async function getAllListings(filters = {}) {
    const conditions = [];
    const values = [];

    if (filters.maxRent !== undefined) {
        values.push(filters.maxRent);
        conditions.push(`listings.rent_amount <= $${values.length}`);


    }

    if (filters.minRent  !== undefined) {
        values.push(filters.minRent);
        conditions.push(`listings.rent_amount <= $${values.length}`)
    }

    let whereClause = '';
    if (conditions.length > 0) {
        whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    const query = `
        SELECT
            listings.id,
            listings.title,
            listings.rent_amount::float AS rent_amount,
            listings.status,
            listing_types.name AS house_type,
            properties.name AS property_name,
            properties.area
        FROM listings
        JOIN properties ON properties.id = listings.property_id
        JOIN listing_types ON listing_types.id = listings.listing_type_id
        ${whereClause}
        ORDER BY
            CASE WHEN listings.status = 'vacant' THEN 0 ELSE 1 END,
            listings.created_at DESC
    `;

    const result = await pool.query(query, values);
    return result.rows;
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
            properties.name AS property_name,
            properties.area,
            properties.latitude::float AS latitude,
            properties.longitude::float AS longitude
        FROM listings
        JOIN properties ON properties.id = listings.property_id
        JOIN listing_types ON listing_types.id = listings.listing_type_id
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