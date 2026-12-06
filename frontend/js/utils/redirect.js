export function getSafeNext(defaultPage) {
    const params = new URLSearchParams(window.location.search);
    const next = params.get('next');

    const looksSafe = typeof next === 'string' && /^[\w-]+\.html(\?[\w=&.%-]*)?$/.test(next);

    return looksSafe ? next : defaultPage;
}