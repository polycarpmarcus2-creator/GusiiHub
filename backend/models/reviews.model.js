import pool from '../config/db.js';
import { buildSet } from '../utils/sqlHelpers.js';

export async function getReviewsByProperty(propertyId, limit, offset) {
    const query = `
        SELECT
            reviews.id, reviews.rating, reviews.comment, reviews.created_at,
            users.full_name AS reviewer_name,
            COUNT(*) OVER()::int AS total_count
        FROM reviews
        JOIN users ON users.id = reviews.user_id
        WHERE reviews.property_id = $1
        ORDER BY reviews.created_at DESC
        LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(query, [propertyId, limit, offset]);

    const total = result.rows.length > 0 ? result.rows[0].total_count : 0;
    const data = result.rows.map(({ total_count, ...row }) => row);

    return { data, total };
}

export async function getPropertyRating(propertyId) {
    const query = `
        SELECT ROUND(AVG(rating), 1)::float AS avg_rating, COUNT(*)::int AS review_count
        FROM reviews
        WHERE property_id = $1
    `;

    const result = await pool.query(query, [propertyId]);
    return result.rows[0];
}

export async function createReview(userId, propertyId, rating, comment) {
    const query = `
        INSERT INTO reviews (user_id, property_id, rating, comment)
        VALUES ($1, $2, $3, $4)
        RETURNING id, user_id, property_id, rating, comment, created_at
    `;

    const result = await pool.query(query, [userId, propertyId, rating, comment]);
    return result.rows[0];
}

export async function findReviewById(id) {
    const query = `
        SELECT id, user_id, property_id, rating, comment
        FROM reviews
        WHERE id = $1
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}

export async function updateReview(id, changes) {
    const { sets, values } = buildSet({ rating: 'rating', comment: 'comment' }, changes);

    values.push(id);

    const query = `
        UPDATE reviews
        SET ${sets.join(', ')}
        WHERE id = $${values.length}
        RETURNING id, user_id, property_id, rating, comment, created_at
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
}

export async function deleteReview(id) {
    const query = `
        DELETE FROM reviews
        WHERE id = $1
        RETURNING id
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}