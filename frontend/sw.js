const SHELL_CACHE = 'gusiihub-shell-v7';
const DATA_CACHE = 'gusiihub-public-listings-v1';
const ASSET_CACHE = 'gusiihub-assets-v3';
const API_ORIGIN = 'https://gusiihub-backend.onrender.com';
const LAST_LISTINGS_KEY = `${API_ORIGIN}/api/listings?__gusiihub_offline_last=1`;

const APP_SHELL = [
    '/', '/index.html', '/offline.html', '/manifest.webmanifest',
    '/css/base.css', '/css/layout.css', '/css/components.css', '/css/splash.css',
    '/js/pages/home.js', '/js/pwa.js', '/js/config.js',
    '/js/api/client.js', '/js/api/auth.api.js', '/js/api/listings.api.js',
    '/js/components/navbar.js', '/js/components/custom-splash.js', '/js/components/listingCard.js', '/js/components/toast.js', '/js/components/dialog.js',
    '/js/utils/dom.js', '/js/utils/format.js', '/js/utils/navigation.js',
    '/js/utils/storage.js', '/js/utils/skeleton.js',
    '/assets/icons/gusiihub-192.png', '/assets/icons/gusiihub-512.png',
    '/assets/images/image%201.jpeg'
];

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(SHELL_CACHE);
        await Promise.all(APP_SHELL.map(async url => {
            try { await cache.add(url); } catch (error) { console.warn('Could not pre-cache app resource:', url); }
        }));
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const keep = new Set([SHELL_CACHE, DATA_CACHE, ASSET_CACHE]);
        const names = await caches.keys();
        await Promise.all(names.filter(name => name.startsWith('gusiihub-') && !keep.has(name)).map(name => caches.delete(name)));
        await self.clients.claim();
    })());
});

function isPublicListingsApi(url) {
    if (url.origin !== API_ORIGIN) return false;
    return url.pathname === '/api/listings'
        || url.pathname === '/api/listing-types'
        || /^\/api\/listings\/\d+$/.test(url.pathname);
}

async function tellClientOffline(event) {
    if (!event.clientId) return;
    const client = await self.clients.get(event.clientId);
    client?.postMessage({ type: 'GUSIIHUB_OFFLINE_LISTINGS' });
}

async function cachedApiResponse(request, event) {
    const cache = await caches.open(DATA_CACHE);
    const cacheKey = new Request(request.url, { method: 'GET' });
    try {
        const response = await fetch(request);
        if (response.ok) {
            await cache.put(cacheKey, response.clone());
            if (new URL(request.url).pathname === '/api/listings') {
                await cache.put(LAST_LISTINGS_KEY, response.clone());
            }
            return response;
        }
        if (response.status < 500) return response;
    } catch (error) {
        // Use the most recent successful public response when the API is unreachable.
    }

    let saved = await cache.match(cacheKey);
    const requestedUrl = new URL(request.url);
    if (!saved && requestedUrl.pathname === '/api/listings') {
        saved = await cache.match(LAST_LISTINGS_KEY);
    }
    if (!saved) return Response.error();
    await tellClientOffline(event);
    return saved;
}

async function trimAssetCache(cache, maxEntries = 100) {
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    await Promise.all(keys.slice(0, keys.length - maxEntries).map(key => cache.delete(key)));
}

async function cacheAsset(request, cacheName = ASSET_CACHE) {
    const cache = await caches.open(cacheName);
    const saved = await cache.match(request);
    if (saved) {
        fetch(request).then(response => {
            if (response.ok || response.type === 'opaque') return cache.put(request, response);
        }).catch(() => {});
        return saved;
    }
    try {
        const response = await fetch(request);
        if (response.ok || response.type === 'opaque') {
            await cache.put(request, response.clone());
            await trimAssetCache(cache);
        }
        return response;
    } catch (error) {
        return Response.error();
    }
}

self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);

    if (isPublicListingsApi(url)) {
        event.respondWith(cachedApiResponse(request, event));
        return;
    }

    if (request.mode === 'navigate' && url.origin === self.location.origin) {
        event.respondWith((async () => {
            try {
                const response = await fetch(request);
                if (response.ok) {
                    const cache = await caches.open(SHELL_CACHE);
                    await cache.put(request, response.clone());
                }
                return response;
            } catch (error) {
                const cache = await caches.open(SHELL_CACHE);
                return await cache.match(request) || await cache.match('/offline.html') || Response.error();
            }
        })());
        return;
    }

    const isLocalAsset = url.origin === self.location.origin
        && /\.(?:css|js|png|jpe?g|webp|svg|woff2?)$/i.test(url.pathname);
    const isIconStylesheet = url.hostname === 'cdnjs.cloudflare.com';
    const isCloudinaryImage = url.hostname === 'res.cloudinary.com' && /\.(?:png|jpe?g|webp)$/i.test(url.pathname);
    if (isLocalAsset || isIconStylesheet || isCloudinaryImage) {
        event.respondWith(cacheAsset(request));
    }
});
