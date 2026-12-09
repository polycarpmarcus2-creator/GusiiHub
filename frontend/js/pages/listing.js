import { fetchListing, fetchListingContact, saveListing } from '../api/listings.api.js';
import { renderNavbar } from '../components/navbar.js';
import { showToast } from '../components/toast.js';
import { el, clear } from '../utils/dom.js';
import { formatMoney } from '../utils/format.js';
import { getToken } from '../utils/storage.js';
import { navigateWithTransition } from '../utils/navigation.js';
import { showSkeleton } from '../utils/skeleton.js';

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
    navigateWithTransition(`login.html?next=${encodeURIComponent(next)}`);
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

    let activeIndex = 0;
    const gallery = el('section', { className: 'listing-gallery', attrs: { 'aria-label': 'Listing photos' } });
    const mainImage = el('img', {
        className: 'gallery-main-image',
        attrs: { src: photos[0].image_url, alt: `${photos[0].photo_type || 'Listing'} photo 1 of ${photos.length}` }
    });
    const counter = el('span', { className: 'gallery-counter', text: `1 / ${photos.length}` });
    const previous = el('button', {
        className: 'gallery-arrow gallery-previous',
        text: '‹',
        attrs: { type: 'button', 'aria-label': 'Previous photo' }
    });
    const next = el('button', {
        className: 'gallery-arrow gallery-next',
        text: '›',
        attrs: { type: 'button', 'aria-label': 'Next photo' }
    });
    const thumbnails = el('div', { className: 'gallery-thumbnails', attrs: { role: 'list', 'aria-label': 'Choose a photo' } });
    previous.disabled = photos.length < 2;
    next.disabled = photos.length < 2;
    const thumbnailButtons = photos.map((photo, index) => {
        const button = el('button', {
            className: `gallery-thumbnail${index === 0 ? ' is-active' : ''}`,
            attrs: { type: 'button', 'aria-label': `Show photo ${index + 1}`, 'aria-pressed': String(index === 0) }
        }, [el('img', { attrs: { src: photo.image_url, alt: '', loading: 'lazy' } })]);
        button.addEventListener('click', () => showPhoto(index));
        thumbnails.append(button);
        return button;
    });

    function showPhoto(index) {
        activeIndex = (index + photos.length) % photos.length;
        const photo = photos[activeIndex];
        mainImage.classList.add('is-changing');
        window.setTimeout(() => {
            mainImage.src = photo.image_url;
            mainImage.alt = `${photo.photo_type || 'Listing'} photo ${activeIndex + 1} of ${photos.length}`;
            mainImage.classList.remove('is-changing');
        }, 120);
        counter.textContent = `${activeIndex + 1} / ${photos.length}`;
        thumbnailButtons.forEach((button, buttonIndex) => {
            const selected = buttonIndex === activeIndex;
            button.classList.toggle('is-active', selected);
            button.setAttribute('aria-pressed', String(selected));
        });
    }

    previous.addEventListener('click', () => showPhoto(activeIndex - 1));
    next.addEventListener('click', () => showPhoto(activeIndex + 1));

    const stage = el('div', { className: 'gallery-stage' }, [mainImage, previous, next, counter]);
    gallery.append(stage);
    if (photos.length > 1) gallery.append(thumbnails);
    return gallery;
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

function renderFavouriteButton() {
    const button = el('button', {
        className: 'button button-secondary',
        attrs: { type: 'button' }
    }, [el('i', { className: 'fa-regular fa-heart', attrs: { 'aria-hidden': 'true' } }), ' Add to favourites']);

    button.addEventListener('click', async () => {
        if (!getToken()) {
            goToLogin();
            return;
        }

        button.disabled = true;
        try {
            await saveListing(listingId);
            button.classList.add('is-favourite');
            button.replaceChildren(el('i', { className: 'fa-solid fa-heart', attrs: { 'aria-hidden': 'true' } }), ' Added to favourites');
            showToast('Added to your favourites', 'success');
        } catch (error) {
            if (error.status === 401) goToLogin();
            else if (error.status === 409) showToast('This listing is already in your favourites', 'info');
            else showToast(error.message, 'error');
        } finally {
            button.disabled = false;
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
            renderFavouriteButton()
        ])
    );
}

async function loadListing() {
    if (!/^\d+$/.test(listingId || '')) {
        showMessage('That listing link is not valid.');
        return;
    }

    showSkeleton(root, { count: 2, variant: 'property' });
    try {
        const listing = await fetchListing(listingId);
        renderListing(listing);
    } catch (error) {
        showMessage(error.status === 404 ? 'This listing was not found, or it is not available yet.' : error.message);
    }
}

renderNavbar();
loadListing();
