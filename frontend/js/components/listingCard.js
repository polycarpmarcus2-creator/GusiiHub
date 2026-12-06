import { el } from '../utils/dom.js';
import { formatMoney } from '../utils/format.js';

export function createListingCard(listing) {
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

    return el('a', { className: 'listing-card', attrs: { href: `listing.html?id=${listing.id}` } }, [
        image,
        el('div', { className: 'card-body' }, [
            badge,
            el('h3', { className: 'card-title', text: listing.title }),
            el('p', { className: 'card-price', text: formatMoney(listing.rent_amount) }),
            el('p', { className: 'card-meta', text: meta }),
            extras.length > 0 ? el('p', { className: 'card-meta', text: extras.join(' · ') }) : null
        ])
    ]);
}