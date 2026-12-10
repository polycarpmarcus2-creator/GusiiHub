import { renderNavbar } from '../components/navbar.js';
import { submitContactMessage } from '../api/contact.api.js';

const form = document.getElementById('contact-form');
const status = document.getElementById('contact-status');
const submitButton = document.getElementById('contact-submit');

renderNavbar();
form.addEventListener('submit', async event => {
    event.preventDefault();
    submitButton.disabled = true;
    status.dataset.state = 'loading';
    status.textContent = 'Sending your message…';
    const body = Object.fromEntries(new FormData(form).entries());
    try {
        const result = await submitContactMessage(body);
        form.reset();
        status.dataset.state = 'success';
        status.textContent = result.message;
    } catch (error) {
        status.dataset.state = 'error';
        status.textContent = error.message;
    } finally {
        submitButton.disabled = false;
    }
});
