import { API_BASE_URL } from '../config.js';
import { registerRequest } from '../api/auth.api.js';
import { renderNavbar } from '../components/navbar.js';
import { setToken, setUser } from '../utils/storage.js';
import { getSafeNext } from '../utils/redirect.js';
import { addPasswordToggle } from '../utils/passwordToggle.js';
import { navigateWithTransition } from '../utils/navigation.js';

console.log('register.js loaded');

const form = document.getElementById('register-form');
const nameInput = document.getElementById('register-name');
const emailInput = document.getElementById('register-email');
const phoneInput = document.getElementById('register-phone');
const passwordInput = document.getElementById('register-password');
const roleSelect = document.getElementById('register-role');
const errorBox = form.querySelector('.form-error');
const submitButton = form.querySelector('.submit-button');

addPasswordToggle(passwordInput);

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    errorBox.hidden = true;
    submitButton.disabled = true;

    try {
        const data = await registerRequest({
            full_name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            phone: phoneInput.value.trim(),
            password: passwordInput.value,
            role: roleSelect.value
        });

        setToken(data.token);
        setUser(data.user);

        navigateWithTransition(getSafeNext('index.html'));
    } catch (error) {
        console.error('Register failed:', error);

        errorBox.textContent = error.message;
        errorBox.hidden = false;
    } finally {
        submitButton.disabled = false;
    }
});

const googleLink = document.getElementById('google-link');

function updateGoogleLink() {
    if (googleLink) {
        googleLink.href = `${API_BASE_URL}/auth/google?role=${roleSelect.value}`;
    }
}

roleSelect.addEventListener('change', updateGoogleLink);
updateGoogleLink();

renderNavbar();
