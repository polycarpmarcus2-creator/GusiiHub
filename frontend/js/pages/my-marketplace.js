import { deleteMyMarketplaceItem, fetchMyMarketplaceItems, setMyMarketplaceAvailability } from '../api/marketplace.api.js';
import { renderNavbar } from '../components/navbar.js';
import { showToast } from '../components/toast.js';
import { showConfirmDialog } from '../components/dialog.js';
import { el, clear } from '../utils/dom.js';
import { formatMoney } from '../utils/format.js';
import { requireRole } from '../utils/guard.js';
import { showSkeleton } from '../utils/skeleton.js';

const root = document.getElementById('my-marketplace-grid');
renderNavbar();

function itemCard(item) {
    const image = item.photos?.[0]?.url;
    const availability = item.availability_status || 'available';
    const media = el('div', { className: 'marketplace-card-media' }, [
        image ? el('img', { className: 'marketplace-card-image', attrs: { src: image, alt: item.item_name, loading: 'lazy' } }) : el('div', { className: 'marketplace-card-image marketplace-image-empty', text: 'No photo' }),
        el('span', { className: `marketplace-review-badge status-${item.status}`, text: item.status.replace('_', ' ') }),
        el('span', { className: `marketplace-availability-badge availability-${availability}`, text: availability })
    ]);
    const toggleButton = el('button', {
        className: 'button button-secondary',
        attrs: { type: 'button' },
        on: { click: async () => {
            toggleButton.disabled = true;
            try {
                await setMyMarketplaceAvailability(item.id, availability === 'sold' ? 'available' : 'sold');
                showToast(availability === 'sold' ? 'Item marked available' : 'Item marked sold', 'success');
                await loadItems();
            } catch (error) {
                showToast(error.message, 'error');
                toggleButton.disabled = false;
            }
        } }
    }, [el('i', { className: `fa-solid ${availability === 'sold' ? 'fa-rotate-left' : 'fa-circle-check'}`, attrs: { 'aria-hidden': 'true' } }), ` Mark ${availability === 'sold' ? 'available' : 'sold'}`]);
    const deleteButton = el('button', {
        className: 'button button-danger',
        attrs: { type: 'button' },
        on: { click: async () => {
            if (!await showConfirmDialog({ title: 'Remove your item?', message: `Remove “${item.item_name}” from the marketplace? This cannot be undone.`, confirmText: 'Remove item', danger: true })) return;
            deleteButton.disabled = true;
            try {
                await deleteMyMarketplaceItem(item.id);
                showToast('Your item was removed', 'success');
                await loadItems();
            } catch (error) {
                showToast(error.message, 'error');
                deleteButton.disabled = false;
            }
        } }
    }, [el('i', { className: 'fa-solid fa-trash', attrs: { 'aria-hidden': 'true' } }), ' Remove item']);

    return el('article', { className: 'marketplace-card my-marketplace-card' }, [
        media,
        el('div', { className: 'marketplace-card-body' }, [
            el('div', { className: 'marketplace-card-title-row' }, [el('span', { className: 'marketplace-category', text: item.category }), el('strong', { className: 'marketplace-card-price', text: formatMoney(item.price) })]),
            el('h2', { className: 'marketplace-card-title', text: item.item_name }),
            el('p', { className: 'marketplace-location', text: item.location }),
            el('p', { className: 'marketplace-description', text: item.description }),
            item.admin_note ? el('p', { className: 'marketplace-admin-note', text: `Admin note: ${item.admin_note}` }) : null,
            el('div', { className: 'marketplace-owner-actions' }, [toggleButton, deleteButton])
        ])
    ]);
}

async function loadItems() {
    showSkeleton(root, { count: 3, variant: 'property' });
    try {
        const result = await fetchMyMarketplaceItems();
        clear(root);
        if (!result.data.length) {
            root.append(el('p', { className: 'state-message', text: 'You have not posted any items yet.' }));
            return;
        }
        root.append(...result.data.map(itemCard));
    } catch (error) {
        clear(root);
        root.append(el('p', { className: 'state-message', text: error.message }));
    }
}

requireRole(['tenant', 'landlord', 'caretaker', 'admin']).then(user => { if (user) loadItems(); });
