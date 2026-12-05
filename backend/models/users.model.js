import pool from '../config/db.js';
import { buildSet } from '../utils/sqlHelpers.js';

export async function findUserByEmail(email) {
    const query = `
        SELECT id, full_name, email, phone, password_hash, role
        FROM users
        WHERE email = $1
    `;

    const result = await pool.query(query, [email]);
    return result.rows[0];
}

export async function findUserById(id) {
    const query = `
        SELECT id, full_name, email, phone, role, created_at
        FROM users
        WHERE id = $1
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}

export async function createUser(fullName, email, phone, passwordHash, role) {
    const query = `
        INSERT INTO users (full_name, email, phone, password_hash, role)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, full_name, email, phone, role, created_at
    `;

    const values = [fullName, email, phone, passwordHash, role];
    const result = await pool.query(query, values);
    return result.rows[0];
}

export async function updateUser(id, changes) {
    const { sets, values } = buildSet({ fullName: 'full_name', phone: 'phone' }, changes);

    values.push(id);

    const query = `
        UPDATE users
        SET ${sets.join(', ')}
        WHERE id = $${values.length}
        RETURNING id, full_name, email, phone, role, created_at
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
}

export async function listUsers(filters = {}) {
    const conditions = ['TRUE'];
    const values = [];

    if (filters.role !== undefined) {
        values.push(filters.role);
        conditions.push(`role = $${values.length}`);
    }

    if (filters.search !== undefined) {
        values.push(`%${filters.search}%`);
        conditions.push(`(full_name ILIKE $${values.length} OR email ILIKE $${values.length})`);
    }

    const limit = filters.limit || 20;
    const offset = ((filters.page || 1) - 1) * limit;

    values.push(limit);
    const limitSlot = values.length;
    values.push(offset);
    const offsetSlot = values.length;

    const query = `
        SELECT id, full_name, email, phone, role, created_at,
               COUNT(*) OVER()::int AS total_count
        FROM users
        WHERE ${conditions.join(' AND ')}
        ORDER BY created_at DESC
        LIMIT $${limitSlot} OFFSET $${offsetSlot}
    `;

    const result = await pool.query(query, values);

    const total = result.rows.length > 0 ? result.rows[0].total_count : 0;
    const data = result.rows.map(({ total_count, ...row }) => row);

    return { data, total };
}

export async function updateUserRole(id, role) {
    const query = `
        UPDATE users
        SET role = $1
        WHERE id = $2
        RETURNING id, full_name, email, role
    `;

    const result = await pool.query(query, [role, id]);
    return result.rows[0];
}

export async function findUserByGoogleId(googleId) {
    const query = `
        SELECT id, full_name, email, phone, role
        FROM users
        WHERE google_id = $1
    `;

    const result = await pool.query(query, [googleId]);
    return result.rows[0];
}

export async function createGoogleUser(fullName, email, googleId, role) {
    const query = `
        INSERT INTO users (full_name, email, google_id, role)
        VALUES ($1, $2, $3, $4)
        RETURNING id, full_name, email, phone, role, created_at
    `;

    const result = await pool.query(query, [fullName, email, googleId, role]);
    return result.rows[0];
}

export async function linkGoogleId(userId, googleId) {
    const query = `
        UPDATE users
        SET google_id = $1
        WHERE id = $2
        RETURNING id, full_name, email, phone, role
    `;

    const result = await pool.query(query, [googleId, userId]);
    return result.rows[0];
}
 