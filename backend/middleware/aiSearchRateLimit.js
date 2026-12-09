const WINDOW_MS = 60_000;
const MAX_REQUESTS = 8;
const requestsByIp = new Map();

export function limitAiSearch(req, res, next) {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const recent = (requestsByIp.get(key) || []).filter(timestamp => now - timestamp < WINDOW_MS);
    if (recent.length >= MAX_REQUESTS) {
        res.set('Retry-After', '60');
        return res.status(429).json({ error: 'Too many AI searches. Please wait a minute and try again.' });
    }
    recent.push(now);
    requestsByIp.set(key, recent);
    if (requestsByIp.size > 1000) {
        for (const [ip, timestamps] of requestsByIp) {
            if (!timestamps.some(timestamp => now - timestamp < WINDOW_MS)) requestsByIp.delete(ip);
        }
    }
    next();
}
