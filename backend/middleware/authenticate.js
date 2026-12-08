import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

export async function authenticate(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Login required' });
    }

    const token = header.split(' ')[1];

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }

    try {
        const result = await pool.query('SELECT id, role FROM users WHERE id = $1', [decoded.id]);
        const user = result.rows[0];
        if (!user) {
            return res.status(401).json({ error: 'Account no longer exists' });
        }

        // Roles can change after a token is issued. Use the live database role
        // so promotions and revocations take effect without trusting stale JWT data.
        req.user = { id: user.id, role: user.role };
        next();
    } catch (error) {
        console.error('Could not load authenticated user:', error.message);
        res.status(500).json({ error: 'Could not verify your account' });
    }
}
