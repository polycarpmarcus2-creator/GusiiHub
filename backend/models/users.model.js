import pool from '../config/db.js';

export async function findUserByEmail(email) {
    const query = `
        SELECT id, full_name, email, phone, password_hash, role
        FROM users
        WHERE email = $1
    `;

    const result = await pool.query(query, [email]);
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




export async function findUserById(id) {
    const query = `
        SELECT id, full_name, email, phone, role, created_at
        FROM users
        WHERE id = $1
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
}
 