import { createProperty } from '../api/landlord.api.js';
import { renderNavbar } from '../components/navbar.js';
import { showToast } from '../components/toast.js';
import { requireRole } from '../utils/guard.js';
import { el, clear } from '../utils/dom.js';

const form = document.querySelector('form');
const nameInput = document.getElementById('property-name');
const areaInput = document.getElementById('property-area');
const descriptionInput = document.getElementById('property-description');
const latitudeInput = document.getElementById('property-latitude');
const longitudeInput = document.getElementById('property-longitude');
const caretakerNameInput = document.getElementById('caretaker-name');
const caretakerPhoneInput = document.getElementById('caretaker-phone');
const locationButton = form.querySelector('.location-button');
const errorBox = form.querySelector('.form-error');
const submitButton = form.querySelector('.submit-button');

locationButton.addEventListener('click', () => {
    if (!navigator.geolocation) {
        showToast('Your browser cannot share its location', 'error');
        return;
    }

    locationButton.disabled = true;

    navigator.geolocation.getCurrentPosition(
        (position) => {
            latitudeInput.value = position.coords.latitude.toFixed(6);
            longitudeInput.value = position.coords.longitude.toFixed(6);
            locationButton.disabled = false;
            showToast('Location filled in. Do this while standing at the property.', 'success');
        },
        () => {
            locationButton.disabled = false;
            showToast('Could not get your location. Allow location access, or type the numbers.', 'error');
        },
        { enableHighAccuracy: true, timeout: 15000 }
    );
});

function showSuccess(property) {
    form.replaceChildren(
        el('h1', { className: 'auth-title', text: 'Property saved' }),
        el('p', { className: 'success-text', text: `${property.name} is saved. An admin will visit it in person to verify the location. Its listings go live after that.` }),
        el('div', { className: 'card-actions' }, [
            el('a', { className: 'button', text: 'Add a listing', attrs: { href: `add-listing.html?property=${property.id}` } }),
            el('a', { className: 'button button-secondary', text: 'Back to dashboard', attrs: { href: 'landlord-dashboard.html' } })
        ])
    );
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    errorBox.hidden = true;
    submitButton.disabled = true;

    const body = {
        name: nameInput.value.trim(),
        area: areaInput.value.trim(),
        latitude: latitudeInput.value,
        longitude: longitudeInput.value
    };

    if (descriptionInput.value.trim() !== '') {
        body.description = descriptionInput.value.trim();
    }

    if (caretakerNameInput.value.trim() !== '') {
        body.caretaker_name = caretakerNameInput.value.trim();
    }

    if (caretakerPhoneInput.value.trim() !== '') {
        body.caretaker_phone = caretakerPhoneInput.value.trim();
    }

    try {
        const data = await createProperty(body);
        showSuccess(data.property);
    } catch (error) {
        console.error('Could not save property:', error);

        errorBox.textContent = error.message;
        errorBox.hidden = false;
        submitButton.disabled = false;
    }
});

async function init() {
    renderNavbar();
    await requireRole(['landlord', 'admin'], 'This page is for landlords and caretakers.');
}

init();