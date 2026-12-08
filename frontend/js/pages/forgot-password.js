import { requestPasswordReset } from '../api/auth.api.js';
import { renderNavbar } from '../components/navbar.js';

const form = document.getElementById('forgot-password-form');
const emailInput = document.getElementById('reset-email');
const message = document.getElementById('reset-message');
const submitButton = form.querySelector('.submit-button');

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    message.hidden = true;
    message.classList.remove('success-text');
    submitButton.disabled = true;

    try {
        const result = await requestPasswordReset(emailInput.value.trim());
        message.textContent = result.message;
        message.hidden = false;
        message.classList.add('success-text');
    } catch (error) {
        message.textContent = error.message;
        message.hidden = false;
    } finally {
        submitButton.disabled = false;
    }
});

renderNavbar();
