import { fetchPendingProperties, fetchReports, fetchUsers, fetchFreeSlots, fetchContactMessages, fetchMarketplaceReviewItems } from '../api/admin.api.js';
import { startAdminPage } from '../utils/adminPage.js';
import { el, clear } from '../utils/dom.js';
import { showSkeleton } from '../utils/skeleton.js';

const statRoot = document.getElementById('admin-stats');

function createStatLink(label, value, href) {
    return el('a', { className: 'stat-card stat-link', attrs: { href } }, [
        el('p', { className: 'stat-value', text: String(value) }),
        el('p', { className: 'stat-label', text: label })
    ]);
}

async function init() {
    const user = await startAdminPage();

    if (!user) {
        return;
    }

    showSkeleton(statRoot, { count: 4 });
    try {
        const [pending, reports, users, slots, contactMessages, marketItems] = await Promise.all([
            fetchPendingProperties(),
            fetchReports({ status: 'open', limit: 1 }),
            fetchUsers({ limit: 1 }),
            fetchFreeSlots(),
            fetchContactMessages({ status: 'new', limit: 1 }).catch(() => ({ total: 0 })),
            fetchMarketplaceReviewItems({ status: 'pending', limit: 1 }).catch(() => ({ total: 0 }))
        ]);

        clear(statRoot);
        statRoot.append(el('div', { className: 'stat-grid' }, [
            createStatLink('Properties waiting for a visit', pending.length, 'admin-pending.html'),
            createStatLink('Open reports', reports.total, 'admin-reports.html'),
            createStatLink('Users', users.total, 'admin-users.html'),
            createStatLink('Free registrations left', slots.remaining, 'admin-registrations.html'),
            createStatLink('New contact messages', contactMessages.total, 'admin-contact.html'),
            createStatLink('Marketplace items waiting review', marketItems.total, 'admin-marketplace.html')
        ]));
    } catch (error) {
        clear(statRoot);
        statRoot.append(el('p', { className: 'state-message', text: error.message }));
    }
}

init();
