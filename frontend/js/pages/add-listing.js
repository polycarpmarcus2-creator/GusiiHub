import { createListing } from '../api/landlord.api.js';
import { fetchListingTypes, fetchAmenities } from '../api/listings.api.js';
import { renderNavbar } from '../components/navbar.js';
import { requireRole } from '../utils/guard.js';
import { el } from '../utils/dom.js';

const propertyId = new URLSearchParams(window.location.search).get('property');

const form = document.querySelector('form');
const typeSelect = document.getElementById('listing-type');
const titleInput = document.getElementById('listing-title');
const rentInput = document.getElementById('listing-rent');
const descriptionInput = document.getElementById('listing-description');
const waterIncluded = document.getElementById('water-included');
const waterCost = document.getElementById('water-cost');
const electricityIncluded = document.getElementById('electricity-included');
const electricityCost = document.getElementById('electricity-cost');
const amenityBox = form.querySelector('.checkbox-group');
const errorBox = form.querySelector('.form-error');
const submitButton = form.querySelector('.submit-button');

async function loadChoices() {
    try {
        const types = await fetchListingTypes();

        if (!Array.isArray(types) || types.length === 0) {
            throw new Error('No house types are set up yet. Ask the admin to run the listing-type seed SQL, then reload this page.');
        }

        const groups = new Map();
        for (const type of types) {
            const category = type.category || 'House types';
            if (!groups.has(category)) {
                const group = document.createElement('optgroup');
                group.label = category;
                groups.set(category, group);
                typeSelect.append(group);
            }
            groups.get(category).append(el('option', { text: type.name, attrs: { value: type.id } }));
        }

        const amenities = await fetchAmenities();

        for (const amenity of amenities) {
            const checkbox = el('input', { attrs: { type: 'checkbox', value: amenity.id } });

            amenityBox.append(el('label', { className: 'checkbox-item' }, [checkbox, amenity.name]));
        }
    } catch (error) {
        errorBox.textContent = error.message;
        errorBox.hidden = false;
    }
}

function readCheckedAmenities() {
    const boxes = amenityBox.querySelectorAll('input[type="checkbox"]:checked');

    return Array.from(boxes).map((box) => Number(box.value));
}

function showSuccess(listing) {
    form.replaceChildren(
        el('h1', { className: 'auth-title', text: 'Listing saved' }),
        el('p', { className: 'success-text', text: `${listing.title} is saved as vacant. It becomes visible to the public once an admin has verified the property.` }),
        el('div', { className: 'card-actions' }, [
            el('a', { className: 'button', text: 'Add another listing', attrs: { href: `add-listing.html?property=${propertyId}` } }),
            el('a', { className: 'button button-secondary', text: 'Manage this property', attrs: { href: `manage-property.html?id=${propertyId}` } })
        ])
    );
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    errorBox.hidden = true;
    submitButton.disabled = true;

    const body = {
        listing_type_id: Number(typeSelect.value),
        title: titleInput.value.trim(),
        rent_amount: Number(rentInput.value),
        water_included: waterIncluded.checked,
        electricity_included: electricityIncluded.checked,
        amenity_ids: readCheckedAmenities()
    };

    if (descriptionInput.value.trim() !== '') {
        body.description = descriptionInput.value.trim();
    }

    if (waterCost.value !== '') {
        body.water_cost = Number(waterCost.value);
    }

    if (electricityCost.value !== '') {
        body.electricity_cost = Number(electricityCost.value);
    }

    try {
        const data = await createListing(propertyId, body);
        showSuccess(data.listing);
    } catch (error) {
        console.error('Could not save listing:', error);

        errorBox.textContent = error.message;
        errorBox.hidden = false;
        submitButton.disabled = false;
    }
});

async function init() {
    renderNavbar();

    if (!/^\d+$/.test(propertyId || '')) {
        form.replaceChildren(el('p', { className: 'state-message', text: 'Open this page from one of your properties.' }));
        return;
    }

    const user = await requireRole(['landlord', 'admin'], 'This page is for landlords and caretakers.');

    if (user) {
        loadChoices();
    }
}

init();
