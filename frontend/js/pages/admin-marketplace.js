import { deleteMarketplaceItem, fetchMarketplaceReviewItems, reviewMarketplaceItem } from '../api/admin.api.js';
import { renderNavbar } from '../components/navbar.js';
import { renderAdminNav } from '../components/adminNav.js';
import { showToast } from '../components/toast.js';
import { showConfirmDialog } from '../components/dialog.js';
import { el, clear } from '../utils/dom.js';
import { formatMoney } from '../utils/format.js';
import { requireRole } from '../utils/guard.js';
import { showSkeleton } from '../utils/skeleton.js';

const root = document.getElementById('admin-marketplace-list');
const filter = document.getElementById('marketplace-review-filter');
renderNavbar();
renderAdminNav();

function card(item) {
    const image = item.photos?.[0]?.url;
    const note = el('textarea', { className: 'marketplace-review-note', attrs: { rows: '2', maxlength: '1000', placeholder: 'Private admin note (optional)', 'aria-label': 'Private admin note' } });
    note.value = item.admin_note || '';
    const actions = el('div', { className: 'marketplace-review-actions' });
    for (const [status, label, icon] of [['approved', 'Approve and publish', 'fa-circle-check'], ['rejected', 'Reject', 'fa-circle-xmark']]) {
        const button = el('button', { className: `button ${status === 'rejected' ? 'button-secondary' : ''}`, attrs: { type: 'button' } }, [el('i', { className: `fa-solid ${icon}`, attrs: { 'aria-hidden': 'true' } }), ` ${label}`]);
        button.addEventListener('click', async () => {
            button.disabled = true;
            try {
                await reviewMarketplaceItem(item.id, { status, admin_note: note.value.trim() });
                showToast(status === 'approved' ? 'Item approved and published' : 'Item rejected', 'success');
                await load();
            } catch (error) { showToast(error.message, 'error'); button.disabled = false; }
        });
        actions.append(button);
    }
    const deleteButton = el('button', { className: 'button button-danger', attrs: { type: 'button' } }, [el('i', { className: 'fa-solid fa-trash', attrs: { 'aria-hidden': 'true' } }), ' Remove item']);
    deleteButton.addEventListener('click', async () => {
        if (!await showConfirmDialog({ title: 'Remove marketplace item?', message: `Permanently remove “${item.item_name}” and its photos? This cannot be undone.`, confirmText: 'Remove item', danger: true })) return;
        deleteButton.disabled = true;
        try {
            await deleteMarketplaceItem(item.id);
            showToast('Marketplace item removed', 'success');
            await load();
        } catch (error) { showToast(error.message, 'error'); deleteButton.disabled = false; }
    });
    actions.append(deleteButton);
    const phone = (item.contact_phone || '').replace(/\D/g, '');
    const contact = phone ? el('a', { className: 'contact-link', text: item.contact_phone, attrs: { href: `tel:${item.contact_phone}` } }) : el('span', { text: 'No contact phone' });
    const photoPanel = el('div', { className: 'marketplace-review-photos' }, (item.photos || []).map((photo, index) => el('img', { attrs: { src: photo.url, alt: `${item.item_name}, photo ${index + 1}`, loading: 'lazy' } })));
    return el('article', { className: 'marketplace-review-card' }, [
        photoPanel,
        el('div', { className: 'marketplace-review-content' }, [
            el('div', { className: 'marketplace-card-title-row' }, [el('span', { className: 'marketplace-category', text: item.category }), el('strong', { className: 'marketplace-card-price', text: formatMoney(item.price) })]),
            el('h2', { className: 'marketplace-card-title', text: item.item_name }),
            el('p', { className: 'marketplace-item-availability', text: `Seller status: ${item.availability_status || 'available'}` }),
            el('p', { className: 'marketplace-location', text: item.location }),
            el('p', { className: 'marketplace-description', text: item.description }),
            el('p', { className: 'card-meta', text: `Seller: ${item.seller_name} · ` }, [contact]),
            el('label', { className: 'marketplace-note-label', text: 'Private admin note' }, [note]),
            actions
        ])
    ]);
}

async function load() {
    showSkeleton(root, { count: 3, variant: 'property' });
    try {
        const result = await fetchMarketplaceReviewItems({ status: filter.value });
        clear(root);
        if (!result.data.length) { root.append(el('p', { className: 'state-message', text: `No ${filter.value} items.` })); return; }
        root.append(...result.data.map(card));
    } catch (error) { clear(root); root.append(el('p', { className: 'state-message', text: error.message })); }
}

filter.addEventListener('change', load);
requireRole(['admin']).then(user => { if (user) load(); });
