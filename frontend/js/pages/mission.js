import { renderNavbar } from '../components/navbar.js';
import { el, clear } from '../utils/dom.js';
import { showToast } from '../components/toast.js';
import { fetchMissionListings, sendMissionInquiry } from '../api/mission.api.js';
import { showSkeleton } from '../utils/skeleton.js';

renderNavbar();
const root = document.getElementById('mission-public-list');

function listingCard(listing) {
    const card = el('article', { className: 'property-card mission-public-card' });
    const photos = Array.isArray(listing.image_urls) ? listing.image_urls.filter(url => typeof url === 'string') : [];
    if (photos.length) {
        let activePhoto = 0;
        const image = el('img', { className: 'mission-thumb', attrs: { src: photos[0], alt: `${listing.title} photo 1 of ${photos.length}`, loading: 'lazy' } });
        const gallery = el('div', { className: 'mission-gallery' }, [image]);
        if (photos.length > 1) {
            const count = el('span', { className: 'mission-gallery-count', text: `1 / ${photos.length}` });
            const showPhoto = (step) => {
                activePhoto = (activePhoto + step + photos.length) % photos.length;
                image.src = photos[activePhoto];
                image.alt = `${listing.title} photo ${activePhoto + 1} of ${photos.length}`;
                count.textContent = `${activePhoto + 1} / ${photos.length}`;
            };
            gallery.append(
                el('button', { className: 'mission-gallery-arrow mission-gallery-prev', text: '‹', attrs: { type: 'button', 'aria-label': 'Previous photo' }, on: { click: () => showPhoto(-1) } }),
                el('button', { className: 'mission-gallery-arrow mission-gallery-next', text: '›', attrs: { type: 'button', 'aria-label': 'Next photo' }, on: { click: () => showPhoto(1) } }),
                count
            );
        }
        card.append(gallery);
    }
    card.append(el('span', { className: 'chip chip-verified', text: 'Confirmed vacant' }));
    card.append(el('h2', { className: 'property-name mission-card-title', text: listing.title }));
    card.append(el('p', { className: 'card-meta', text: `${listing.house_type} · ${listing.area}` }));
    card.append(el('p', { className: 'mission-rent', text: `KSh ${Number(listing.rent_amount).toLocaleString()} / month` }));
    if (listing.description) card.append(el('p', { text: listing.description }));
    const form = el('form', { className: 'mission-inquiry-form' });
    const name = el('input', { attrs: { required: '', maxlength: '120', placeholder: 'Your name', 'aria-label': 'Your name' } });
    const phone = el('input', { attrs: { required: '', maxlength: '40', placeholder: 'Your phone number', 'aria-label': 'Your phone number' } });
    const message = el('textarea', { attrs: { maxlength: '800', placeholder: 'Optional message', 'aria-label': 'Optional message', rows: '2' } });
    const button = el('button', { className: 'button', text: 'Ask GusiiHub to connect us', attrs: { type: 'submit' } });
    form.append(name, phone, message, button);
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        button.disabled = true;
        try {
            const result = await sendMissionInquiry(listing.id, { tenant_name: name.value.trim(), tenant_phone: phone.value.trim(), message: message.value.trim() });
            form.replaceWith(el('p', { className: 'success-text', text: result.message }));
        } catch (error) {
            showToast(error.message, 'error');
            button.disabled = false;
        }
    });
    card.append(form);
    return card;
}

showSkeleton(root, { count: 3, variant: 'listing' });
try {
    const listings = await fetchMissionListings();
    clear(root);
    root.append(...(listings.length ? listings.map(listingCard) : [el('p', { className: 'state-message', text: 'There are no confirmed Mission listings yet. Check back soon.' })]));
} catch (error) {
    clear(root);
    root.append(el('p', { className: 'state-message', text: error.message }));
}
