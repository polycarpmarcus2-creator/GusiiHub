import { fetchListing, fetchListingContact, saveListing } from '../api/listings.api.js';
import { renderNavbar } from '../components/navbar.js';
import { showToast } from '../components/toast.js';
import { el, clear } from '../utils/dom.js';
import { formatMoney } from '../utils/format.js';
import { getToken } from '../utils/storage.js';

const root = document.getElementById('listing-root');
const listingId = new URLSearchParams(window.location.search).get('id');

function showMessage(text) {
    clear(root);
    root.append(
        el('p', { className: 'state-message', text }),
        el('a', { className: 'button', text: 'Back to listings', attrs: { href: 'index.html' } })
    );
}

function goToLogin() {
    const next = `listing.html?id=${listingId}`;
    window.location.href = `login.html?next=${encodeURIComponent(next)}`;
}

function describeUtility(name, included, cost) {
    if (included) {
        return `${name}: included in the rent`;
    }

    if (cost !== null && cost !== undefined) {
        return `${name}: ${formatMoney(cost)}, paid separately`;
    }

    return `${name}: not included`;
}

function phoneLink(phone) {
    if (!phone) {
        return el('span', { text: 'Not provided' });
    }

    const digits = phone.replace(/[^\d+]/g, '');

    return el('a', { className: 'contact-link', text: phone, attrs: { href: `tel:${digits}` } });
}

function renderPhotos(photos) {
    if (photos.length === 0) {
        return el('div', { className: 'detail-photo detail-photo-empty', text: 'No photos yet' });
    }

    return el('div', { className: 'photo-strip' }, photos.map((photo) => (
        el('img', {
            className: 'detail-photo',
            attrs: { src: photo.image_url, alt: `${photo.photo_type} photo`, loading: 'lazy' }
        })
    )));
}

function renderContactBox() {
    const box = el('div', { className: 'contact-box' });

    const button = el('button', {
        className: 'button',
        text: 'Show contact numbers',
        attrs: { type: 'button' }
    });

    button.addEventListener('click', async () => {
        if (!getToken()) {
            goToLogin();
            return;
        }

        button.disabled = true;

        try {
            const contact = await fetchListingContact(listingId);

            clear(box);
            box.append(
                el('p', { className: 'contact-line' }, [
                    el('span', { className: 'contact-label', text: `Landlord (${contact.landlord_name}): ` }),
                    phoneLink(contact.landlord_phone)
                ]),
                el('p', { className: 'contact-line' }, [
                    el('span', { className: 'contact-label', text: `Caretaker (${contact.caretaker_name || 'not given'}): ` }),
                    phoneLink(contact.caretaker_phone)
                ])
            );
        } catch (error) {
            button.disabled = false;

            if (error.status === 401) {
                goToLogin();
                return;
            }

            showToast(error.message, 'error');
        }
    });

    box.append(button);

    return box;
}

function renderSaveButton() {
    const button = el('button', {
        className: 'button button-secondary',
        text: 'Save this listing',
        attrs: { type: 'button' }
    });

    button.addEventListener('click', async () => {
        if (!getToken()) {
            goToLogin();
            return;
        }

        try {
            await saveListing(listingId);
            showToast('Saved to your list', 'success');
        } catch (error) {
            if (error.status === 401) {
                goToLogin();
                return;
            }

            showToast(error.message, error.status === 409 ? 'info' : 'error');
        }
    });

    return button;
}

function renderListing(listing) {
    clear(root);

    document.title = `${listing.title} | GusiiHub`;

    const rating = listing.avg_rating !== null
        ? `★ ${listing.avg_rating} (${listing.review_count} review${listing.review_count === 1 ? '' : 's'})`
        : 'No reviews yet';

    const amenityList = listing.amenities.length > 0
        ? el('ul', { className: 'amenity-list' }, listing.amenities.map((amenity) => el('li', { text: amenity.name })))
        : el('p', { className: 'muted', text: 'No amenities listed' });

    const mapLink = el('a', {
        className: 'contact-link',
        text: 'Open the location on a map',
        attrs: {
            href: `https://www.google.com/maps?q=${listing.latitude},${listing.longitude}`,
            target: '_blank',
            rel: 'noopener'
        }
    });

    root.append(
        el('a', { className: 'back-link', text: '← Back to listings', attrs: { href: 'index.html' } }),
        renderPhotos(listing.photos),
        el('div', { className: 'detail-header' }, [
            el('span', {
                className: `badge badge-${listing.status}`,
                text: listing.status === 'vacant' ? 'Vacant' : 'Occupied'
            }),
            el('h1', { className: 'detail-title', text: listing.title }),
            el('p', { className: 'detail-price', text: formatMoney(listing.rent_amount) }),
            el('p', { className: 'detail-meta', text: `${listing.house_type} · ${listing.property_name} · ${listing.area || 'Kisii'}` }),
            el('p', { className: 'detail-meta', text: rating })
        ]),
        el('section', { className: 'detail-section' }, [
            el('h2', { text: 'About this place' }),
            el('p', { text: listing.description || 'No description yet.' })
        ]),
        el('section', { className: 'detail-section' }, [
            el('h2', { text: 'Water and electricity' }),
            el('p', { text: describeUtility('Water', listing.water_included, listing.water_cost) }),
            el('p', { text: describeUtility('Electricity', listing.electricity_included, listing.electricity_cost) })
        ]),
        el('section', { className: 'detail-section' }, [
            el('h2', { text: 'Amenities' }),
            amenityList
        ]),
        el('section', { className: 'detail-section' }, [
            el('h2', { text: 'Location' }),
            mapLink
        ]),
        el('section', { className: 'detail-section' }, [
            el('h2', { text: 'Contact' }),
            el('p', { className: 'muted', text: 'Payment is made in person, never through this site.' }),
            renderContactBox(),
            renderSaveButton()
        ])
    );
}

async function loadListing() {
    if (!/^\d+$/.test(listingId || '')) {
        showMessage('That listing link is not valid.');
        return;
    }

    try {
        const listing = await fetchListing(listingId);
        renderListing(listing);
    } catch (error) {
        showMessage(error.status === 404 ? 'This listing was not found, or it is not available yet.' : error.message);
    }
}

renderNavbar();
loadListing();