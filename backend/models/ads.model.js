import pool from '../config/db.js';
import { buildSet } from '../utils/sqlHelpers.js';

export async function getActiveAds(placement) {
    const values = [];
    let placementClause = '';

    if (placement !== undefined) {
        values.push(placement);
        placementClause = `AND placement = $${values.length}`;
    }

    const query = `
        SELECT id, business_name, image_url, link_url, placement
        FROM ads
        WHERE is_active = TRUE
          AND start_date <= CURRENT_DATE
          AND (end_date IS NULL OR end_date >= CURRENT_DATE)
          ${placementClause}
        ORDER BY created_at DESC
    `;

    const result = await pool.query(query, values);
    return result.rows;
}

export async function createAd(businessName, imageUrl, linkUrl, placement, startDate, endDate) {
    const query = `
        INSERT INTO ads (business_name, image_url, link_url, placement, start_date, end_date)
        VALUES ($1, $2, $3, COALESCE($4, 'home'), COALESCE($5::date, CURRENT_DATE), $6::date)
        RETURNING id, business_name, image_url, link_url, placement, start_date, end_date, is_active
    `;

    const values = [businessName, imageUrl, linkUrl, placement, startDate, endDate];
    const result = await pool.query(query, values);
    return result.rows[0];
}

export async function updateAd(id, changes) {
    const columnNames = {
        businessName: 'business_name',
        imageUrl: 'image_url',
        linkUrl: 'link_url',
        placement: 'placement',
        startDate: 'start_date',
        endDate: 'end_date',
        isActive: 'is_active'
    };

    const { sets, values } = buildSet(columnNames, changes);

    values.push(id);

    const query = `
        UPDATE ads
        SET ${sets.join(', ')}
        WHERE id = $${values.length}
        RETURNING id, business_name, image_url, link_url, placement, start_date, end_date, is_active
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
}

export async function deleteAd(id) {
    const query = `
        DELETE FROM ads
        WHERE id = $1
        RETURNING id
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}


export async function getAllAds() {
    const query = `
        SELECT
            id, business_name, image_url, link_url, placement,
            to_char(start_date, 'YYYY-MM-DD') AS start_date,
            to_char(end_date, 'YYYY-MM-DD') AS end_date,
            is_active
        FROM ads
        ORDER BY created_at DESC
    `;

    const result = await pool.query(query);
    return result.rows;
}