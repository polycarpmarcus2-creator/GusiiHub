import { el, clear } from '../utils/dom.js';
import { installNavigationTransitions, navigateWithTransition } from '../utils/navigation.js';
import { getToken, getUser, setUser, clearSession } from '../utils/storage.js';
import { fetchMe } from '../api/auth.api.js';
import { registerPWA } from '../pwa.js';
import { showPromptDialog } from './dialog.js';

let menuButton = null;
let menuPanel = null;
let sharePanel = null;
let shareButton = null;
let listenersReady = false;
let menuCloseTimer = null;
const THEME_STORAGE_KEY = 'gusiihub-theme';

function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
}

function getSavedTheme() {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
}

function createThemeToggle() {
    const button = el('button', {
        className: 'theme-toggle',
        attrs: { type: 'button' }
    });

    function render(theme) {
        const dark = theme === 'dark';
        button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
        button.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
        button.replaceChildren(
            el('i', { className: `fa-solid ${dark ? 'fa-sun' : 'fa-moon'}`, attrs: { 'aria-hidden': 'true' } }),
            el('span', { text: dark ? 'Light mode' : 'Dark mode' })
        );
    }

    render(getSavedTheme());
    button.addEventListener('click', () => {
        const theme = getSavedTheme() === 'dark' ? 'light' : 'dark';
        localStorage.setItem(THEME_STORAGE_KEY, theme);
        applyTheme(theme);
        render(theme);
    });

    return button;
}

function setShareOpen(open) {
    if (!sharePanel || !shareButton) return;
    sharePanel.hidden = !open;
    shareButton.setAttribute('aria-expanded', String(open));
}

function createShareControl() {
    shareButton = el('button', {
        className: 'share-button',
        attrs: { type: 'button', 'aria-label': 'Share GusiiHub', 'aria-expanded': 'false', 'aria-controls': 'gusii-share-options', title: 'Share GusiiHub' }
    }, [el('i', { className: 'fa-solid fa-share-nodes', attrs: { 'aria-hidden': 'true' } }), el('span', { text: 'Share' })]);

    sharePanel = el('div', { className: 'share-panel', attrs: { id: 'gusii-share-options', role: 'group', 'aria-label': 'Share GusiiHub' } });
    sharePanel.hidden = true;
    const shareUrl = new URL('/', window.location.origin).href;
    const shareText = 'Find a home in Kisii with GusiiHub';
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(`${shareText} ${shareUrl}`);

    for (const [label, icon, href] of [
        ['WhatsApp', 'fa-brands fa-whatsapp', `https://wa.me/?text=${encodedText}`],
        ['Telegram', 'fa-brands fa-telegram', `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(shareText)}`],
        ['Facebook', 'fa-brands fa-facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`],
        ['X', 'fa-brands fa-x-twitter', `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodedUrl}`]
    ]) {
        sharePanel.append(el('a', { className: 'share-option', attrs: { href, target: '_blank', rel: 'noopener noreferrer' } }, [
            el('i', { className: icon, attrs: { 'aria-hidden': 'true' } }), label
        ]));
    }

    const copyButton = el('button', { className: 'share-option', attrs: { type: 'button' } }, [
        el('i', { className: 'fa-solid fa-link', attrs: { 'aria-hidden': 'true' } }), 'Copy app link'
    ]);
    copyButton.addEventListener('click', async () => {
        try {
            if (!navigator.clipboard?.writeText) {
                await showPromptDialog({ title: 'Copy GusiiHub link', message: 'The link is selected. Copy it, then paste it into a message.', defaultValue: shareUrl, confirmText: 'Done', cancelText: 'Close', selectValue: true });
                return;
            }
            await navigator.clipboard.writeText(shareUrl);
            copyButton.lastChild.textContent = 'Link copied';
            window.setTimeout(() => { copyButton.lastChild.textContent = 'Copy app link'; }, 1800);
        } catch {
            await showPromptDialog({ title: 'Copy GusiiHub link', message: 'The link is selected. Copy it, then paste it into a message.', defaultValue: shareUrl, confirmText: 'Done', cancelText: 'Close', selectValue: true });
        }
    });
    sharePanel.append(copyButton);

    shareButton.addEventListener('click', async () => {
        if (navigator.share) {
            try {
                await navigator.share({ title: 'GusiiHub', text: shareText, url: shareUrl });
                setShareOpen(false);
                return;
            } catch (error) {
                if (error.name === 'AbortError') return;
            }
        }
        setShareOpen(sharePanel.hidden);
    });

    return el('div', { className: 'share-control' }, [shareButton, sharePanel]);
}

function setMenuOpen(open) {
    if (!menuPanel || !menuButton) return;

    window.clearTimeout(menuCloseTimer);
    menuPanel.classList.toggle('menu-panel-open', open);
    menuPanel.inert = !open;
    menuPanel.setAttribute('aria-hidden', String(!open));
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu');
}

function logout() {
    try {
        clearSession();
    } catch (error) {
        console.warn('Could not clear the saved session:', error);
    }
    navigateWithTransition('index.html', { replace: true });
}

function closeMenu() {
    setMenuOpen(false);
}

function setupGlobalListeners() {
    if (listenersReady) {
        return;
    }

    listenersReady = true;
    installNavigationTransitions();

    document.addEventListener('click', (event) => {
        const clickedInside = menuPanel && menuButton
            && (menuPanel.contains(event.target) || menuButton.contains(event.target));
        const clickedInsideShare = sharePanel && shareButton
            && (sharePanel.contains(event.target) || shareButton.contains(event.target));

        if (!clickedInside) {
            closeMenu();
        }
        if (!clickedInsideShare) setShareOpen(false);
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            menuButton?.focus();
            closeMenu();
            setShareOpen(false);
        }
    });
}

function getMenuGroups(user, currentPage = '') {
    if (!user) {
        return [{
            title: null,
            links: [['index.html', 'Home', 'fa-house'], ['marketplace.html', 'Marketplace', 'fa-store'], ['about.html', 'About GusiiHub', 'fa-circle-info'], ['contact.html', 'Contact us', 'fa-envelope'], ['mission.html', 'Mission of GusiiHub', 'fa-handshake-angle'], ['login.html', 'Log in', 'fa-right-to-bracket'], ['register.html', 'Create an account', 'fa-user-plus']]
        }];
    }

    const generalLinks = [['index.html', 'Home', 'fa-house'], ['marketplace.html', 'Marketplace', 'fa-store'], ['about.html', 'About GusiiHub', 'fa-circle-info'], ['contact.html', 'Contact us', 'fa-envelope'], ['mission.html', 'Mission of GusiiHub', 'fa-handshake-angle'], ['favourites.html', 'My favourites', 'fa-heart']];
    if (user.role === 'admin') generalLinks.splice(generalLinks.findIndex(([href]) => href === 'mission.html'), 1);
    const groups = [{ title: null, links: generalLinks }];

    groups.push({
        title: 'Marketplace',
        links: [['marketplace-sell.html', 'Sell an item', 'fa-circle-plus'], ['my-marketplace.html', 'My items', 'fa-box-open']]
    });

    if (user.role === 'landlord') {
        groups.push({
            title: 'Landlord',
            links: [['landlord-dashboard.html', 'My dashboard', 'fa-gauge-high'], ['add-property.html', 'Add a property', 'fa-building']]
        });
    }

    if (user.role === 'admin') {
        const adminLinks = [
            ['admin-dashboard.html', 'Overview', 'fa-chart-pie'],
            ['admin-pending.html', 'Pending properties', 'fa-location-dot'],
            ['admin-reports.html', 'Reports', 'fa-flag'],
            ['admin-users.html', 'Users', 'fa-users'],
            ['admin-ads.html', 'Ads', 'fa-bullhorn'],
            ['admin-registrations.html', 'Registrations', 'fa-clipboard-check'],
            ['admin-contact.html', 'Contact messages', 'fa-envelope'],
            ['admin-marketplace.html', 'Marketplace review', 'fa-store']
        ];
        if (!currentPage.startsWith('admin-')) {
            adminLinks.push(['admin-mission.html', 'Mission of GusiiHub', 'fa-handshake-angle']);
        }
        groups.push({
            title: 'Admin',
            links: adminLinks
        });
    }

    return groups;
}

function buildMenuPanel(user) {
    const panel = el('div', { className: 'menu-panel' });
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';

    panel.id = 'site-menu-panel';
    panel.setAttribute('aria-hidden', 'true');
    panel.inert = true;

    for (const group of getMenuGroups(user, currentPage)) {
        if (group.title) {
            panel.append(el('p', { className: 'menu-title', text: group.title }));
        }

        for (const [href, label, iconName] of group.links) {
            panel.append(el('a', {
                className: href === currentPage ? 'menu-link menu-link-active' : 'menu-link',
                attrs: { href }
            }, [
                el('i', { className: 'fa-solid ' + iconName + ' menu-icon', attrs: { 'aria-hidden': 'true' } }),
                label
            ]));
        }
    }

    if (user) {
        panel.append(el('div', { className: 'menu-footer' }, [
            el('p', { className: 'menu-user', text: `${user.full_name} (${user.role})` }),
            el('button', {
                className: 'button button-secondary menu-logout',
                attrs: { type: 'button' },
                on: { click: logout }
            }, [el('i', { className: 'fa-solid fa-arrow-right-from-bracket', attrs: { 'aria-hidden': 'true' } }), 'Log out'])
        ]));
    }

    return panel;
}

function drawNavbar(root, user) {
    clear(root);
    applyTheme(getSavedTheme());

    menuPanel = buildMenuPanel(user);

    menuButton = el('button', {
        className: 'menu-button',
        attrs: { type: 'button', 'aria-expanded': 'false', 'aria-controls': 'site-menu-panel', 'aria-label': 'Open the menu' }
    }, [
        el('i', { className: 'fa-solid fa-bars', attrs: { 'aria-hidden': 'true' } }),
        'Menu'
    ]);

    menuButton.addEventListener('click', () => {
        setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
    });

    const menuWrapper = el('div', { className: 'menu-wrapper' }, [menuButton, menuPanel]);
    menuWrapper.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'touch' && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
            setMenuOpen(true);
        }
    });
    menuWrapper.addEventListener('pointerleave', () => {
        if (!menuWrapper.contains(document.activeElement)) {
            menuCloseTimer = window.setTimeout(closeMenu, 140);
        }
    });
    menuWrapper.addEventListener('focusin', () => setMenuOpen(true));
    menuWrapper.addEventListener('focusout', (event) => {
        if (!menuWrapper.contains(event.relatedTarget)) {
            menuCloseTimer = window.setTimeout(closeMenu, 120);
        }
    });

    const nav = el('nav', { className: 'navbar' }, [
        el('a', {
            className: 'nav-brand',
            attrs: { href: 'index.html', 'aria-label': 'GusiiHub home' }
        }, [
            el('img', { className: 'nav-brand-logo', attrs: { src: '/assets/icons/gusiihub-512.png', alt: '' } }),
            el('span', { className: 'nav-brand-name' }, [
                el('span', { className: 'brand-gusii', text: 'Gusii' }),
                el('span', { className: 'brand-hub', text: 'Hub' })
            ])
        ]),
        el('div', { className: 'nav-actions' }, [createShareControl(), createThemeToggle(), menuWrapper])
    ]);

    root.append(nav);
    setupGlobalListeners();
}

export async function renderNavbar() {
    registerPWA();
    const root = document.getElementById('navbar-root');

    if (!root) {
        return;
    }

    applyTheme(getSavedTheme());

    let user = getToken() ? getUser() : null;
    drawNavbar(root, user);

    if (!getToken()) {
        return;
    }

    try {
        const data = await fetchMe();
        user = data.user;
        setUser(user);
    } catch (error) {
        if (error.status === 401) {
            user = null;
        }
    }

    drawNavbar(root, user);
}
