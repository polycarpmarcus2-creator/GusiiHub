import jwt from 'jsonwebtoken';

export function generateToken(user) {
    const payload = { id: user.id, role: user.role };

    return jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN
    });
}