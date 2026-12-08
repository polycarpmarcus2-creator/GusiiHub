import { resetPassword } from '../api/auth.api.js';
import { renderNavbar } from '../components/navbar.js';
import { addPasswordToggle } from '../utils/passwordToggle.js';

const form = document.getElementById('reset-password-form');
const passwordInput = document.getElementById('new-password');
const confirmInput = document.getElementById('confirm-password');
const message = document.getElementById('reset-message');
const submitButton = form.querySelector('.submit-button');
const token = new URLSearchParams(window.location.search).get('token');

addPasswordToggle(passwordInput);
addPasswordToggle(confirmInput);

if (!token) {
    message.textContent = 'This reset link is incomplete. Request a new password reset link.';
    message.hidden = false;
    submitButton.disabled = true;
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    message.hidden = true;

    if (passwordInput.value !== confirmInput.value) {
        message.textContent = 'The passwords do not match.';
        message.hidden = false;
        return;
    }

    submitButton.disabled = true;
    try {
        const result = await resetPassword(token, passwordInput.value);
        message.textContent = result.message;
        message.hidden = false;
        message.classList.add('success-text');
        form.querySelector('.auth-switch a').textContent = 'Log in now';
        passwordInput.value = '';
        confirmInput.value = '';
    } catch (error) {
        message.textContent = error.message;
        message.hidden = false;
    } finally {
        submitButton.disabled = false;
    }
});

renderNavbar();
