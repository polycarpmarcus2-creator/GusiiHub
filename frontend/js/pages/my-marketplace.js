import { fetchMyMarketplaceItems } from '../api/marketplace.api.js';
import { renderNavbar } from '../components/navbar.js';
import { el, clear } from '../utils/dom.js';
import { formatMoney } from '../utils/format.js';
import { requireRole } from '../utils/guard.js';
import { showSkeleton } from '../utils/skeleton.js';

const root = document.getElementById('my-marketplace-grid');
renderNavbar();
showSkeleton(root, { count: 3, variant: 'property' });
requireRole(['tenant', 'landlord', 'caretaker', 'admin']).then(async user => {
    if (!user) return;
    try {
        const result = await fetchMyMarketplaceItems();
        clear(root);
        if (!result.data.length) {
            root.append(el('p', { className: 'state-message', text: 'You have not posted any items yet.' }));
            return;
        }
        root.append(...result.data.map(item => {
            const image = item.photos?.[0]?.url;
            return el('article', { className: 'marketplace-card my-marketplace-card' }, [
                el('div', { className: 'marketplace-card-media' }, [image ? el('img', { className: 'marketplace-card-image', attrs: { src: image, alt: item.item_name, loading: 'lazy' } }) : el('div', { className: 'marketplace-card-image marketplace-image-empty', text: 'No photo' }), el('span', { className: `marketplace-review-badge status-${item.status}`, text: item.status.replace('_', ' ') })]),
                el('div', { className: 'marketplace-card-body' }, [el('div', { className: 'marketplace-card-title-row' }, [el('span', { className: 'marketplace-category', text: item.category }), el('strong', { className: 'marketplace-card-price', text: formatMoney(item.price) })]), el('h2', { className: 'marketplace-card-title', text: item.item_name }), el('p', { className: 'marketplace-location', text: item.location }), el('p', { className: 'marketplace-description', text: item.description }), item.admin_note ? el('p', { className: 'marketplace-admin-note', text: `Admin note: ${item.admin_note}` }) : null])
            ]);
        }));
    } catch (error) {
        clear(root); root.append(el('p', { className: 'state-message', text: error.message }));
    }
});
