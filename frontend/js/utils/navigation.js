let navigationPending = false;
let clickHandlerInstalled = false;
let navigationTimer = null;
const EXIT_DURATION_MS = 160;

function resetNavigationState() {
    if (navigationTimer !== null) {
        window.clearTimeout(navigationTimer);
        navigationTimer = null;
    }
    navigationPending = false;
    document.documentElement.classList.remove('page-is-leaving');
}

// Browsers can restore a page from the back/forward cache with its JavaScript
// state and DOM classes intact. Clear the exit lock so restored links work.
window.addEventListener('pageshow', event => {
    if (event.persisted) resetNavigationState();
});
window.addEventListener('popstate', resetNavigationState);

export function navigateWithTransition(destination, { replace = false } = {}) {
    let target;
    try {
        target = new URL(destination, window.location.href);
    } catch {
        return;
    }

    if (target.origin !== window.location.origin) {
        if (replace) window.location.replace(target.href);
        else window.location.assign(target.href);
        return;
    }

    if (target.href === window.location.href || navigationPending) return;
    navigationPending = true;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion) document.documentElement.classList.add('page-is-leaving');

    navigationTimer = window.setTimeout(() => {
        navigationTimer = null;
        if (replace) window.location.replace(target.href);
        else window.location.assign(target.href);
    }, reduceMotion ? 0 : EXIT_DURATION_MS);
}

export function installNavigationTransitions() {
    if (clickHandlerInstalled) return;
    clickHandlerInstalled = true;

    document.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (!(event.target instanceof Element)) return;

        const link = event.target.closest('a[href]');
        if (!link || link.hasAttribute('download') || link.target && link.target !== '_self') return;

        let target;
        try { target = new URL(link.href, window.location.href); } catch { return; }
        if (target.origin !== window.location.origin) return;
        if (target.pathname === window.location.pathname && target.search === window.location.search) return;

        event.preventDefault();
        navigateWithTransition(target.href);
    });
}
