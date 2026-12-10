import { fetchMarketplaceItems } from '../api/marketplace.api.js';
import { renderNavbar } from '../components/navbar.js';
import { el, clear } from '../utils/dom.js';
import { formatMoney } from '../utils/format.js';
import { showSkeleton } from '../utils/skeleton.js';
import { getToken } from '../utils/storage.js';
import { navigateWithTransition } from '../utils/navigation.js';

const grid = document.getElementById('marketplace-grid');
const status = document.getElementById('marketplace-status');
const form = document.getElementById('marketplace-filter');
const searchInput = document.getElementById('marketplace-search');
const categoryInput = document.getElementById('marketplace-category');

function whatsappNumber(phone) {
    let digits = phone.replace(/\D/g, '');
    if (digits.startsWith('0')) digits = `254${digits.slice(1)}`;
    else if (digits.startsWith('7') || digits.startsWith('1')) digits = `254${digits}`;
    return digits;
}

function itemCard(item) {
    const photos = Array.isArray(item.photos) ? item.photos : [];
    const image = el('img', { className: 'marketplace-card-image', attrs: { src: photos[0]?.url || 'assets/images/marketplace-placeholder.svg', alt: item.item_name, loading: 'lazy' } });
    const photoCount = el('span', { className: 'marketplace-photo-count', text: `${photos.length} photo${photos.length === 1 ? '' : 's'}` });
    if (photos.length > 1) {
        const switcher = el('div', { className: 'marketplace-photo-switcher', attrs: { 'aria-label': 'Item photos' } });
        photos.forEach((photo, index) => {
            const button = el('button', { className: `marketplace-photo-dot${index === 0 ? ' is-active' : ''}`, attrs: { type: 'button', 'aria-label': `Show photo ${index + 1}`, 'aria-pressed': String(index === 0) } });
            button.addEventListener('click', () => {
                image.src = photo.url;
                switcher.querySelectorAll('button').forEach((dot, dotIndex) => {
                    dot.classList.toggle('is-active', dotIndex === index);
                    dot.setAttribute('aria-pressed', String(dotIndex === index));
                });
            });
            switcher.append(button);
        });
        const media = el('div', { className: 'marketplace-card-media' }, [image, photoCount, switcher]);
        return buildCard(item, media);
    }
    return buildCard(item, el('div', { className: 'marketplace-card-media' }, [image, photoCount]));
}

function buildCard(item, media) {
    const phone = whatsappNumber(item.contact_phone || '');
    const isSold = item.availability_status === 'sold';
    if (isSold) media.append(el('span', { className: 'marketplace-availability-badge availability-sold', text: 'Sold' }));
    const contact = isSold
        ? el('span', { className: 'button button-secondary marketplace-contact-button marketplace-sold-contact', text: 'Sold' })
        : phone
        ? el('a', { className: 'button marketplace-contact-button', text: 'Contact seller', attrs: { href: `https://wa.me/${phone}?text=${encodeURIComponent(`Hello, I saw your ${item.item_name} on GusiiHub Marketplace.`)}`, target: '_blank', rel: 'noopener noreferrer' } }, [el('i', { className: 'fa-brands fa-whatsapp', attrs: { 'aria-hidden': 'true' } })])
        : el('a', { className: 'button marketplace-contact-button', text: 'Call seller', attrs: { href: `tel:${item.contact_phone}` } });
    return el('article', { className: 'marketplace-card' }, [
        media,
        el('div', { className: 'marketplace-card-body' }, [
            el('div', { className: 'marketplace-card-title-row' }, [el('span', { className: 'marketplace-category', text: item.category }), el('span', { className: 'marketplace-card-price', text: formatMoney(item.price) })]),
            el('h2', { className: 'marketplace-card-title', text: item.item_name }),
            el('p', { className: 'marketplace-location' }, [el('i', { className: 'fa-solid fa-location-dot', attrs: { 'aria-hidden': 'true' } }), ` ${item.location}`]),
            el('p', { className: 'marketplace-description', text: item.description }),
            el('div', { className: 'marketplace-card-footer' }, [el('span', { className: 'marketplace-seller', text: `Seller: ${item.seller_name}` }), contact])
        ])
    ]);
}

async function loadItems() {
    showSkeleton(grid, { count: 6, variant: 'property' });
    status.textContent = '';
    try {
        const result = await fetchMarketplaceItems({ search: searchInput.value.trim(), category: categoryInput.value, limit: 48 });
        clear(grid);
        if (!result.data.length) {
            grid.append(el('p', { className: 'state-message', text: 'No approved items match that search yet.' }));
            return;
        }
        grid.append(...result.data.map(itemCard));
        status.textContent = `${result.total} item${result.total === 1 ? '' : 's'} available`;
    } catch (error) {
        clear(grid);
        grid.append(el('p', { className: 'state-message', text: error.message }));
    }
}

form.addEventListener('submit', event => { event.preventDefault(); loadItems(); });
categoryInput.addEventListener('change', loadItems);
document.querySelector('.marketplace-sell-cta').addEventListener('click', event => {
    if (!getToken()) {
        event.preventDefault();
        navigateWithTransition(`login.html?next=${encodeURIComponent('marketplace-sell.html')}`);
    }
});
renderNavbar();
loadItems();
