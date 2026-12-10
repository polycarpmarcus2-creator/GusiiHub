const WINDOW_MS = 15 * 60_000;
const MAX_MESSAGES = 5;
const submittedByIp = new Map();

export function limitContactSubmissions(req, res, next) {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const recent = (submittedByIp.get(key) || []).filter(timestamp => now - timestamp < WINDOW_MS);
    if (recent.length >= MAX_MESSAGES) {
        res.set('Retry-After', String(Math.ceil((WINDOW_MS - (now - recent[0])) / 1000)));
        return res.status(429).json({ error: 'You have sent several messages recently. Please try again later.' });
    }
    recent.push(now);
    submittedByIp.set(key, recent);
    if (submittedByIp.size > 1000) {
        for (const [ip, timestamps] of submittedByIp) {
            if (!timestamps.some(timestamp => now - timestamp < WINDOW_MS)) submittedByIp.delete(ip);
        }
    }
    next();
}
