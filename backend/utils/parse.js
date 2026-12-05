export function toNumber(value) {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    if (typeof value === 'string' && value.trim() === '') return null;

    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

export function toPositiveInteger(value) {
    const number = toNumber(value);
    return number !== null && Number.isInteger(number) && number >= 1 ? number : null;
}

export function toNonNegativeNumber(value) {
    const number = toNumber(value);
    return number !== null && number >= 0 ? number : null;
}

export function getPaging(query, defaultLimit = 20, maxLimit = 50) {
    const page = query.page === undefined ? 1 : toPositiveInteger(query.page);
    const limit = query.limit === undefined ? defaultLimit : toPositiveInteger(query.limit);

    if (page === null || limit === null) return null;

    return { page, limit: Math.min(limit, maxLimit) };
}

export function cleanText(value) {
    if (typeof value !== 'string') return null;

    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
}

export function isTextOrNull(value) {
    return value === null || typeof value === 'string';
}

export function isValidDate(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}