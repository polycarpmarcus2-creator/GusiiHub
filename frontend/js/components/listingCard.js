import { el } from '../utils/dom.js';
import { formatMoney } from '../utils/format.js';
import { saveListing, unsaveListing } from '../api/listings.api.js';
import { getToken } from '../utils/storage.js';
import { showToast } from './toast.js';

export function createListingCard(listing, { isSaved = false, onUnsave = null } = {}) {
    const image = listing.cover_photo
        ? el('img', {
            className: 'card-image',
            attrs: { src: listing.cover_photo, alt: listing.title, loading: 'lazy' }
        })
        : el('div', { className: 'card-image card-image-empty', text: 'No photo yet' });

    const badge = el('span', {
        className: `badge badge-${listing.status}`,
        text: listing.status === 'vacant' ? 'Vacant' : 'Occupied'
    });

    const meta = [listing.house_type, listing.area].filter(Boolean).join(' · ');

    const extras = [];

    if (listing.avg_rating !== null && listing.avg_rating !== undefined) {
        extras.push(`★ ${listing.avg_rating}`);
    }

    if (listing.distance_km !== null && listing.distance_km !== undefined) {
        extras.push(`${listing.distance_km} km away`);
    }

    const link = el('a', { className: 'listing-card-link', attrs: { href: `listing.html?id=${listing.id}` } }, [
        image,
        el('div', { className: 'card-body' }, [
            badge,
            el('h3', { className: 'card-title', text: listing.title }),
            el('p', { className: 'card-price', text: formatMoney(listing.rent_amount) }),
            el('p', { className: 'card-meta', text: meta }),
            extras.length > 0 ? el('p', { className: 'card-meta', text: extras.join(' · ') }) : null
        ])
    ]);

    const favouriteButton = el('button', {
        className: `favourite-button${isSaved ? ' is-favourite' : ''}`,
        attrs: { type: 'button', 'aria-label': isSaved ? 'Remove from favourites' : 'Add to favourites', 'aria-pressed': String(isSaved), title: isSaved ? 'Remove from favourites' : 'Add to favourites' }
    }, [el('i', { className: `fa-${isSaved ? 'solid' : 'regular'} fa-heart`, attrs: { 'aria-hidden': 'true' } })]);

    favouriteButton.addEventListener('click', async (event) => {
        event.preventDefault();
        event.stopPropagation();

        if (!getToken()) {
            const next = window.location.pathname.split('/').pop() + window.location.search;
            window.location.href = `login.html?next=${encodeURIComponent(next)}`;
            return;
        }

        favouriteButton.disabled = true;
        try {
            if (favouriteButton.getAttribute('aria-pressed') === 'true') {
                await unsaveListing(listing.id);
                if (onUnsave) onUnsave(listing.id);
                else showToast('Removed from your favourites', 'info');
                favouriteButton.classList.remove('is-favourite');
                favouriteButton.setAttribute('aria-pressed', 'false');
                favouriteButton.setAttribute('aria-label', 'Add to favourites');
                favouriteButton.title = 'Add to favourites';
                favouriteButton.firstElementChild.className = 'fa-regular fa-heart';
            } else {
                await saveListing(listing.id);
                favouriteButton.classList.add('is-favourite');
                favouriteButton.setAttribute('aria-pressed', 'true');
                favouriteButton.setAttribute('aria-label', 'Remove from favourites');
                favouriteButton.title = 'Remove from favourites';
                favouriteButton.firstElementChild.className = 'fa-solid fa-heart';
                showToast('Added to your favourites', 'success');
            }
        } catch (error) {
            if (error.status === 401) {
                const next = window.location.pathname.split('/').pop() + window.location.search;
                window.location.href = `login.html?next=${encodeURIComponent(next)}`;
            } else if (error.status === 409) {
                favouriteButton.classList.add('is-favourite');
                favouriteButton.setAttribute('aria-pressed', 'true');
                favouriteButton.firstElementChild.className = 'fa-solid fa-heart';
            } else {
                showToast(error.message, 'error');
            }
        } finally {
            favouriteButton.disabled = false;
        }
    });

    return el('article', { className: 'listing-card' }, [link, favouriteButton]);
}
