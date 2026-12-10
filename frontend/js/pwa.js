let registrationStarted = false;

export function registerPWA() {
    if (registrationStarted || !('serviceWorker' in navigator)) return;
    registrationStarted = true;

    navigator.serviceWorker.addEventListener('message', event => {
        if (event.data?.type === 'GUSIIHUB_OFFLINE_LISTINGS') {
            showOfflineBanner('Offline mode — showing rental homes saved from your recent visits.');
        }
    });

    window.addEventListener('offline', () => {
        showOfflineBanner('You are offline. GusiiHub will try to show your saved rental results.');
    });
    window.addEventListener('online', () => {
        const banner = document.getElementById('pwa-offline-banner');
        if (!banner) return;
        banner.hidden = false;
        banner.classList.add('pwa-back-online');
        banner.textContent = 'You are back online.';
        window.setTimeout(() => { banner.hidden = true; banner.classList.remove('pwa-back-online'); }, 2400);
    });

    if (!navigator.onLine) showOfflineBanner('You are offline. GusiiHub will try to show your saved rental results.');
    navigator.serviceWorker.register('/sw.js', { scope: '/' })
        .catch(error => console.warn('GusiiHub offline support could not start:', error.message));
}

function showOfflineBanner(message) {
    const banner = document.getElementById('pwa-offline-banner');
    if (!banner) return;
    banner.classList.remove('pwa-back-online');
    banner.hidden = false;
    banner.textContent = message;
}
