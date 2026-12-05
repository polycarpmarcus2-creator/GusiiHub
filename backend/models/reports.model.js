import pool from '../config/db.js';

export async function createReport(reporterId, listingId, propertyId, reason, details) {
    const query = `
        INSERT INTO reports (reporter_id, listing_id, property_id, reason, details)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, listing_id, property_id, reason, details, status, created_at
    `;

    const result = await pool.query(query, [reporterId, listingId, propertyId, reason, details]);
    return result.rows[0];
}

export async function getReports(status, limit, offset) {
    const values = [];
    let whereClause = '';

    if (status !== undefined) {
        values.push(status);
        whereClause = `WHERE reports.status = $${values.length}`;
    }

    values.push(limit);
    const limitSlot = values.length;
    values.push(offset);
    const offsetSlot = values.length;

    const query = `
        SELECT
            reports.id, reports.reason, reports.details, reports.status,
            reports.admin_note, reports.created_at,
            reports.listing_id, reports.property_id,
            users.full_name AS reporter_name,
            listings.title AS listing_title,
            properties.name AS property_name,
            COUNT(*) OVER()::int AS total_count
        FROM reports
        JOIN users ON users.id = reports.reporter_id
        LEFT JOIN listings ON listings.id = reports.listing_id
        LEFT JOIN properties ON properties.id = COALESCE(reports.property_id, listings.property_id)
        ${whereClause}
        ORDER BY reports.created_at DESC
        LIMIT $${limitSlot} OFFSET $${offsetSlot}
    `;

    const result = await pool.query(query, values);

    const total = result.rows.length > 0 ? result.rows[0].total_count : 0;
    const data = result.rows.map(({ total_count, ...row }) => row);

    return { data, total };
}

export async function updateReport(id, status, adminNote) {
    const query = `
        UPDATE reports
        SET status = $1, admin_note = $2
        WHERE id = $3
        RETURNING id, status, admin_note
    `;

    const result = await pool.query(query, [status, adminNote, id]);
    return result.rows[0];
}