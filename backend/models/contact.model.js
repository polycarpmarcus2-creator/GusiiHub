import pool from '../config/db.js';

export async function createContactMessage({ name, email, phone, topic, message }) {
    const result = await pool.query(`
        INSERT INTO contact_messages (name, email, phone, topic, message)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, name, email, phone, topic, status, created_at
    `, [name, email, phone, topic, message]);
    return result.rows[0];
}

export async function getContactMessages(status, limit = 50) {
    const values = [];
    const where = status ? (values.push(status), `WHERE status = $${values.length}`) : '';
    values.push(limit);
    const result = await pool.query(`
        SELECT id, name, email, phone, topic, message, status, admin_note, created_at, updated_at,
               COUNT(*) OVER()::int AS total_count
        FROM contact_messages
        ${where}
        ORDER BY CASE status WHEN 'new' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END, created_at DESC
        LIMIT $${values.length}
    `, values);
    return {
        data: result.rows.map(({ total_count, ...message }) => message),
        total: result.rows.length ? result.rows[0].total_count : 0
    };
}

export async function updateContactMessage(id, status, adminNote) {
    const result = await pool.query(`
        UPDATE contact_messages
        SET status = $2, admin_note = $3, updated_at = NOW()
        WHERE id = $1
        RETURNING id, status, admin_note, updated_at
    `, [id, status, adminNote]);
    return result.rows[0];
}
