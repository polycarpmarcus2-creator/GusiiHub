import bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'node:crypto';
import pool from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const RESET_LINK_LIFETIME_MINUTES = 30;
const GENERIC_MESSAGE = 'If an account exists for that email, we’ll send a password reset link.';
const requestTimes = new Map();

function hashToken(token) {
    return createHash('sha256').update(token).digest('hex');
}

function allowRequest(ip) {
    const now = Date.now();
    const recent = (requestTimes.get(ip) || []).filter((time) => now - time < 15 * 60 * 1000);
    if (recent.length >= 5) return false;
    recent.push(now);
    requestTimes.set(ip, recent);
    if (requestTimes.size > 5000) {
        for (const [address, times] of requestTimes) {
            if (!times.some((time) => now - time < 15 * 60 * 1000)) requestTimes.delete(address);
        }
    }
    return true;
}

async function sendResetEmail(email, resetUrl) {
    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            from: process.env.EMAIL_FROM,
            to: [email],
            subject: 'Reset your GusiiHub password',
            text: `Use this link to reset your GusiiHub password. It expires in ${RESET_LINK_LIFETIME_MINUTES} minutes: ${resetUrl}`,
            html: `<p>We received a request to reset your GusiiHub password.</p><p><a href="${resetUrl}">Reset your password</a></p><p>This link expires in ${RESET_LINK_LIFETIME_MINUTES} minutes. If you did not request this, you can ignore this email.</p>`
        })
    });

    if (!response.ok) {
        console.error('Password reset email provider returned status', response.status);
        throw new Error('Email provider rejected the password reset message');
    }
}

export const requestPasswordReset = asyncHandler(async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Enter a valid email address' });
    }

    const ip = req.ip || 'unknown';
    if (!allowRequest(ip)) {
        return res.status(429).json({ error: 'Too many reset requests. Please wait 15 minutes and try again.' });
    }

    const frontendUrl = process.env.FRONTEND_URL?.replace(/\/+$/, '');
    if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM || !frontendUrl) {
        return res.status(503).json({ error: 'Password reset email is not configured yet. Please contact GusiiHub support.' });
    }

    const result = await pool.query('SELECT id, email FROM users WHERE LOWER(email) = $1 LIMIT 1', [email]);
    const user = result.rows[0];
    if (!user) return res.json({ message: GENERIC_MESSAGE });

    const token = randomBytes(32).toString('hex');
    const tokenHash = hashToken(token);
    await pool.query('DELETE FROM password_reset_tokens WHERE user_id = $1', [user.id]);
    await pool.query(
        `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, NOW() + ($3 * INTERVAL '1 minute'))`,
        [user.id, tokenHash, RESET_LINK_LIFETIME_MINUTES]
    );

    const resetUrl = `${frontendUrl}/reset-password.html?token=${token}`;
    try {
        await sendResetEmail(user.email, resetUrl);
    } catch (error) {
        await pool.query('DELETE FROM password_reset_tokens WHERE token_hash = $1', [tokenHash]);
        console.error('Could not send password reset email:', error.message);
        return res.status(502).json({ error: 'Could not send the reset email right now. Please try again later.' });
    }

    res.json({ message: GENERIC_MESSAGE });
});

export const resetPassword = asyncHandler(async (req, res) => {
    const { token, password } = req.body || {};
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) {
        return res.status(400).json({ error: 'This reset link is invalid or has expired. Request a new one.' });
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
        return res.status(400).json({ error: 'Password must be between 8 and 128 characters' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const tokenHash = hashToken(token);
        const match = await client.query(
            `SELECT id, user_id FROM password_reset_tokens
             WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()
             FOR UPDATE`,
            [tokenHash]
        );
        const resetRecord = match.rows[0];
        if (!resetRecord) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'This reset link is invalid or has expired. Request a new one.' });
        }

        const passwordHash = await bcrypt.hash(password, 12);
        await client.query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, resetRecord.user_id]);
        await client.query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1', [resetRecord.id]);
        await client.query('DELETE FROM password_reset_tokens WHERE user_id = $1 AND id <> $2', [resetRecord.user_id, resetRecord.id]);
        await client.query('COMMIT');

        res.json({ message: 'Your password has been reset. You can now log in with your new password.' });
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
    } finally {
        client.release();
    }
});
