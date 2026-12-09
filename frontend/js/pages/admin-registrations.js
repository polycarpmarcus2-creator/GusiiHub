import { fetchFreeSlots, recordRegistrationPayment } from '../api/admin.api.js';
import { startAdminPage } from '../utils/adminPage.js';
import { showToast } from '../components/toast.js';

const slotText = document.getElementById('slot-text');
const form = document.querySelector('.form-card');
const propertyInput = document.getElementById('reg-property');
const amountInput = document.getElementById('reg-amount');
const methodSelect = document.getElementById('reg-method');
const errorBox = form.querySelector('.form-error');
const submitButton = form.querySelector('.submit-button');

async function loadSlots() {
    slotText.textContent = '';
    slotText.classList.add('skeleton-block', 'skeleton-line');
    try {
        const slots = await fetchFreeSlots();
        slotText.classList.remove('skeleton-block', 'skeleton-line');
        slotText.textContent = `${slots.used} of ${slots.limit} free registrations used. ${slots.remaining} left.`;
    } catch (error) {
        slotText.classList.remove('skeleton-block', 'skeleton-line');
        slotText.textContent = error.message;
    }
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    errorBox.hidden = true;
    submitButton.disabled = true;

    const body = { property_id: Number(propertyInput.value) };

    if (amountInput.value !== '') {
        body.amount = Number(amountInput.value);
    }

    if (methodSelect.value !== '') {
        body.method = methodSelect.value;
    }

    try {
        const data = await recordRegistrationPayment(body);

        showToast(data.registration.is_free ? 'Registered as a free slot' : 'Payment recorded', 'success');
        form.reset();
        await loadSlots();
    } catch (error) {
        errorBox.textContent = error.message;
        errorBox.hidden = false;
    } finally {
        submitButton.disabled = false;
    }
});

async function init() {
    const user = await startAdminPage();

    if (user) {
        loadSlots();
    }
}

init();