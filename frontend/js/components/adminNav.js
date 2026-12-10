import { el, clear } from '../utils/dom.js';

const TABS = [
    ['admin-dashboard.html', 'Overview'],
    ['admin-pending.html', 'Pending properties'],
    ['admin-reports.html', 'Reports'],
    ['admin-users.html', 'Users'],
    ['admin-ads.html', 'Ads'],
    ['admin-registrations.html', 'Registrations'],
    ['admin-contact.html', 'Contact messages'],
    ['admin-marketplace.html', 'Marketplace review'],
    ['admin-mission.html', 'Mission of GusiiHub']
];

export function renderAdminNav() {
    const root = document.getElementById('admin-nav-root');

    if (!root) {
        return;
    }

    clear(root);

    const currentPage = window.location.pathname.split('/').pop();

    const links = TABS.map(([href, label]) => el('a', {
        className: href === currentPage ? 'tab tab-active' : 'tab',
        text: label,
        attrs: { href }
    }));

    root.append(el('div', { className: 'admin-tabs' }, links));
}
