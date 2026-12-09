import { el } from '../utils/dom.js';
import { formatMoney } from '../utils/format.js';
import { saveListing, unsaveListing } from '../api/listings.api.js';
import { getToken } from '../utils/storage.js';
import { showToast } from './toast.js';
import { navigateWithTransition } from '../utils/navigation.js';

export function createListingCard(listing, { isSaved = false, onUnsave = null } = {}) {
    const image = listing.cover_photo
        ? el('img', {
            className: 'card-image',
            attrs: { src: listing.cover_photo, alt: listing.title, loading: 'lazy' }
        })
        : el('div', { className: 'card-image card-image-empty' }, [
            el('i', { className: 'fa-regular fa-image', attrs: { 'aria-hidden': 'true' } }),
            el('span', { text: 'Photos coming soon' })
        ]);

    const badge = el('span', {
        className: `badge badge-${listing.status}`,
        text: listing.status === 'vacant' ? 'Vacant' : 'Occupied'
    });

    const extras = [];

    if (listing.avg_rating !== null && listing.avg_rating !== undefined) {
        extras.push(`★ ${listing.avg_rating}`);
    }

    if (listing.distance_km !== null && listing.distance_km !== undefined) {
        extras.push(`${listing.distance_km} km away`);
    }

    const amenityNames = Array.isArray(listing.amenities) ? listing.amenities : [];
    if (listing.water_included) extras.push('Water included');
    const wifi = amenityNames.find(name => /wi[- ]?fi|wireless/i.test(name));
    if (wifi) extras.push('Wi-Fi');
    if (listing.electricity_included) extras.push('Power included');

    const media = el('div', { className: 'card-media' }, [image, badge]);

    const link = el('a', { className: 'listing-card-link', attrs: { href: `listing.html?id=${listing.id}` } }, [
        media,
        el('div', { className: 'card-body' }, [
            el('h3', { className: 'card-title', text: listing.title }),
            el('p', { className: 'card-price', text: `${formatMoney(listing.rent_amount)} / mo` }),
            el('p', { className: 'card-meta card-location' }, [
                el('i', { className: 'fa-solid fa-location-dot', attrs: { 'aria-hidden': 'true' } }),
                document.createTextNode(` ${[listing.house_type, listing.area].filter(Boolean).join(' · ')}`)
            ]),
            extras.length > 0 ? el('div', { className: 'card-amenities' }, extras.map((item) => {
                const icon = item === 'Water included' ? 'fa-droplet'
                    : item === 'Wi-Fi' ? 'fa-wifi'
                        : item === 'Power included' ? 'fa-bolt'
                            : item.includes('km away') ? 'fa-person-walking'
                                : 'fa-star';
                return el('span', { className: 'card-amenity' }, [
                    el('i', { className: `fa-solid ${icon}`, attrs: { 'aria-hidden': 'true' } }),
                    document.createTextNode(item)
                ]);
            })) : null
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
            navigateWithTransition(`login.html?next=${encodeURIComponent(next)}`);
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
                navigateWithTransition(`login.html?next=${encodeURIComponent(next)}`);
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
