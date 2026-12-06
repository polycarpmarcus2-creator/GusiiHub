import { renderNavbar } from '../components/navbar.js';
import { el, clear } from '../utils/dom.js';
import { showToast } from '../components/toast.js';
import { fetchMissionListings, sendMissionInquiry } from '../api/mission.api.js';

renderNavbar();
const root = document.getElementById('mission-public-list');

function listingCard(listing) {
    const card = el('article', { className: 'property-card mission-public-card' });
    const photo = listing.image_urls?.[0];
    if (photo) card.append(el('img', { className: 'mission-thumb', attrs: { src: photo, alt: listing.title, loading: 'lazy' } }));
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

try {
    const listings = await fetchMissionListings();
    clear(root);
    root.append(...(listings.length ? listings.map(listingCard) : [el('p', { className: 'state-message', text: 'There are no confirmed Mission listings yet. Check back soon.' })]));
} catch (error) {
    clear(root);
    root.append(el('p', { className: 'state-message', text: error.message }));
}
