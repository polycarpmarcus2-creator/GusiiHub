import pool from '../config/db.js';

export async function createMarketplaceItem(item, photos) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await client.query(`
            INSERT INTO marketplace_items
                (seller_id, item_name, category, description, price, location, seller_name, contact_phone)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
            RETURNING id, seller_id, item_name, category, description, price::float AS price,
                      location, seller_name, contact_phone, status, availability_status, created_at
        `, [item.sellerId, item.itemName, item.category, item.description, item.price,
            item.location, item.sellerName, item.contactPhone]);
        const created = result.rows[0];
        for (const [index, photo] of photos.entries()) {
            await client.query(`INSERT INTO marketplace_item_photos (item_id, image_url, storage_id, sort_order)
                VALUES ($1,$2,$3,$4)`, [created.id, photo.url, photo.publicId, index]);
        }
        await client.query('COMMIT');
        return { ...created, photos: photos.map(photo => photo.url) };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

export async function listMarketplaceItems({ status = 'approved', sellerId, category, search, limit = 24, offset = 0, includePrivate = false } = {}) {
    const values = [];
    const where = [];
    if (status) { values.push(status); where.push(`i.status = $${values.length}`); }
    if (sellerId) { values.push(sellerId); where.push(`i.seller_id = $${values.length}`); }
    if (category) { values.push(category); where.push(`i.category = $${values.length}`); }
    if (search) {
        values.push(`%${search}%`);
        where.push(`(i.item_name ILIKE $${values.length} OR i.description ILIKE $${values.length} OR i.location ILIKE $${values.length})`);
    }
    values.push(limit); const limitSlot = values.length;
    values.push(offset); const offsetSlot = values.length;
    const result = await pool.query(`
        SELECT i.id, ${includePrivate ? 'i.seller_id' : 'NULL::bigint AS seller_id'}, i.item_name, i.category, i.description, i.price::float AS price,
               i.location, i.seller_name, i.contact_phone, i.status, i.availability_status, ${includePrivate ? 'i.admin_note' : 'NULL::text AS admin_note'}, i.created_at,
               COALESCE(json_agg(json_build_object('url', p.image_url, 'id', p.id) ORDER BY p.sort_order)
                   FILTER (WHERE p.id IS NOT NULL), '[]'::json) AS photos,
               COUNT(*) OVER()::int AS total
        FROM marketplace_items i
        LEFT JOIN marketplace_item_photos p ON p.item_id = i.id
        ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
        GROUP BY i.id
        ORDER BY CASE i.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, i.created_at DESC
        LIMIT $${limitSlot} OFFSET $${offsetSlot}
    `, values);
    return { data: result.rows.map(({ total, ...row }) => row), total: result.rows[0]?.total || 0 };
}

export async function updateMarketplaceStatus(id, status, adminNote) {
    const result = await pool.query(`UPDATE marketplace_items SET status=$2, admin_note=$3, updated_at=NOW()
        WHERE id=$1 RETURNING id, status, admin_note, updated_at`, [id, status, adminNote]);
    return result.rows[0];
}

export async function updateMarketplaceAvailability(id, sellerId, availabilityStatus) {
    const result = await pool.query(`UPDATE marketplace_items
        SET availability_status=$3, updated_at=NOW()
        WHERE id=$1 AND seller_id=$2
        RETURNING id, availability_status, updated_at`, [id, sellerId, availabilityStatus]);
    return result.rows[0] || null;
}

export async function deleteMarketplaceItem(id, sellerId = null) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const item = await client.query(`SELECT id FROM marketplace_items
            WHERE id=$1 AND ($2::bigint IS NULL OR seller_id=$2) FOR UPDATE`, [id, sellerId]);
        if (!item.rowCount) {
            await client.query('ROLLBACK');
            return null;
        }
        const photos = await client.query('SELECT storage_id FROM marketplace_item_photos WHERE item_id=$1', [id]);
        await client.query('DELETE FROM marketplace_items WHERE id=$1', [id]);
        await client.query('COMMIT');
        return photos.rows.map(photo => photo.storage_id).filter(Boolean);
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}
