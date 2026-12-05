import pool from '../config/db.js';

export async function createNotification(userId, title, message) {
    const query = `
        INSERT INTO notifications (user_id, title, message)
        VALUES ($1, $2, $3)
        RETURNING id, user_id, title, message, is_read, created_at
    `;

    const result = await pool.query(query, [userId, title, message]);
    return result.rows[0];
}

export async function getNotifications(userId, unreadOnly, limit, offset) {
    const query = `
        SELECT id, title, message, is_read, created_at, COUNT(*) OVER()::int AS total_count
        FROM notifications
        WHERE user_id = $1 AND ($2::boolean = FALSE OR is_read = FALSE)
        ORDER BY created_at DESC
        LIMIT $3 OFFSET $4
    `;

    const result = await pool.query(query, [userId, unreadOnly, limit, offset]);

    const total = result.rows.length > 0 ? result.rows[0].total_count : 0;
    const data = result.rows.map(({ total_count, ...row }) => row);

    return { data, total };
}

export async function markNotificationRead(id, userId) {
    const query = `
        UPDATE notifications
        SET is_read = TRUE
        WHERE id = $1 AND user_id = $2
        RETURNING id, is_read
    `;

    const result = await pool.query(query, [id, userId]);
    return result.rows[0];
}