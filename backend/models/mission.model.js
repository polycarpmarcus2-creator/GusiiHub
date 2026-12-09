import pool from '../config/db.js';

const LEAD_FIELDS = `
    id, title, house_type, area, rent_amount::float AS rent_amount, description,
    image_urls, source_platform, source_url, poster_name, poster_contact,
    verification_status, availability_status, is_published, admin_notes,
    created_by, created_at, updated_at
`;

export async function getPublicMissionLeads() {
    const result = await pool.query(`
        SELECT id, title, house_type, area, rent_amount::float AS rent_amount,
               description, image_urls, created_at
        FROM mission_leads
        WHERE is_published = TRUE
          AND verification_status = 'verified'
          AND availability_status = 'vacant'
          AND area ILIKE '%Kisii%'
        ORDER BY created_at DESC
    `);
    return result.rows;
}

export async function createMissionLead(data, adminId) {
    const result = await pool.query(`
        INSERT INTO mission_leads (
            title, house_type, area, rent_amount, description, image_urls,
            source_platform, source_url, poster_name, poster_contact, admin_notes, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12)
        RETURNING ${LEAD_FIELDS}
    `, [data.title, data.house_type, data.area, data.rent_amount, data.description,
        JSON.stringify(data.image_urls), data.source_platform, data.source_url,
        data.poster_name, data.poster_contact, data.admin_notes, adminId]);
    return result.rows[0];
}

export async function createMissionSource(sourcePlatform, sourceUrl, adminId) {
    const result = await pool.query(`
        INSERT INTO mission_source_links (source_platform, source_url, created_by)
        VALUES ($1, $2, $3)
        ON CONFLICT (source_url) DO UPDATE SET source_url = EXCLUDED.source_url
        RETURNING id, source_platform, source_url, status, admin_notes, created_by, created_at, updated_at
    `, [sourcePlatform, sourceUrl, adminId]);
    return result.rows[0];
}

export async function getMissionSources() {
    const result = await pool.query(`
        SELECT id, source_platform, source_url, status, admin_notes, created_by, created_at, updated_at
        FROM mission_source_links
        ORDER BY CASE status WHEN 'new' THEN 0 ELSE 1 END, created_at DESC
    `);
    return result.rows;
}

export async function updateMissionSource(id, status, adminNotes) {
    const result = await pool.query(`
        UPDATE mission_source_links
        SET status = $2, admin_notes = COALESCE($3, admin_notes), updated_at = NOW()
        WHERE id = $1
        RETURNING id, source_platform, source_url, status, admin_notes, created_by, created_at, updated_at
    `, [id, status, adminNotes ?? null]);
    return result.rows[0];
}

export async function getAdminMissionLeads() {
    const result = await pool.query(`
        SELECT ${LEAD_FIELDS},
               (SELECT COUNT(*)::int FROM mission_inquiries i WHERE i.lead_id = mission_leads.id) AS inquiry_count,
               EXISTS (
                   SELECT 1 FROM mission_leads other
                   WHERE other.id <> mission_leads.id
                     AND (
                         (regexp_replace(other.poster_contact, '[^0-9]', '', 'g') <> ''
                          AND regexp_replace(other.poster_contact, '[^0-9]', '', 'g') =
                              regexp_replace(mission_leads.poster_contact, '[^0-9]', '', 'g'))
                         OR (LOWER(other.house_type) = LOWER(mission_leads.house_type)
                             AND LOWER(other.area) = LOWER(mission_leads.area)
                             AND ABS(other.rent_amount - mission_leads.rent_amount) <= GREATEST(mission_leads.rent_amount * 0.1, 500))
                         OR other.image_urls ?| ARRAY(SELECT jsonb_array_elements_text(mission_leads.image_urls))
                     )
               ) AS possible_duplicate
        FROM mission_leads
        ORDER BY is_published ASC, created_at DESC
    `);
    return result.rows;
}

export async function updateMissionLead(id, changes) {
    const result = await pool.query(`
        UPDATE mission_leads
        SET verification_status = COALESCE($2, verification_status),
            availability_status = COALESCE($3, availability_status),
            is_published = COALESCE($4, is_published),
            admin_notes = COALESCE($5, admin_notes),
            updated_at = NOW()
        WHERE id = $1
        RETURNING ${LEAD_FIELDS}
    `, [id, changes.verification_status ?? null, changes.availability_status ?? null,
        changes.is_published ?? null, changes.admin_notes ?? null]);
    return result.rows[0];
}

export async function createMissionInquiry(leadId, tenantName, tenantPhone, message) {
    const result = await pool.query(`
        INSERT INTO mission_inquiries (lead_id, tenant_name, tenant_phone, message)
        SELECT id, $2, $3, $4
        FROM mission_leads
        WHERE id = $1 AND is_published = TRUE
          AND verification_status = 'verified'
          AND availability_status = 'vacant'
        RETURNING id, lead_id, tenant_name, tenant_phone, message, status, created_at
    `, [leadId, tenantName, tenantPhone, message]);
    return result.rows[0];
}

export async function getMissionInquiries() {
    const result = await pool.query(`
        SELECT i.id, i.lead_id, i.tenant_name, i.tenant_phone, i.message, i.status, i.created_at,
               l.title AS listing_title, l.poster_name, l.poster_contact
        FROM mission_inquiries i
        JOIN mission_leads l ON l.id = i.lead_id
        ORDER BY i.created_at DESC
    `);
    return result.rows;
}

export async function updateMissionInquiry(id, status) {
    const result = await pool.query(`
        UPDATE mission_inquiries SET status = $2
        WHERE id = $1
        RETURNING id, lead_id, tenant_name, tenant_phone, message, status, created_at
    `, [id, status]);
    return result.rows[0];
}
