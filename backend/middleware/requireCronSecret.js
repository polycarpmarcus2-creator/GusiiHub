import { timingSafeEqual } from 'node:crypto';

export function requireCronSecret(req, res, next) {
    const expected = process.env.CRON_SECRET?.trim();
    if (!expected) {
        return res.status(503).json({ error: 'Cron health check is not configured' });
    }

    const authorization = req.get('authorization') || '';
    const bearerToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
    const provided = (req.get('x-cron-secret') || bearerToken || '').trim();
    const expectedBytes = Buffer.from(expected);
    const providedBytes = Buffer.from(provided);

    if (providedBytes.length !== expectedBytes.length || !timingSafeEqual(providedBytes, expectedBytes)) {
        return res.status(401).json({ error: 'Unauthorized health check' });
    }

    next();
}
