import { API_BASE_URL } from '../config.js';
import { loginRequest } from '../api/auth.api.js';
import { renderNavbar } from '../components/navbar.js';
import { setToken, setUser } from '../utils/storage.js';
import { getSafeNext } from '../utils/redirect.js';
import { addPasswordToggle } from '../utils/passwordToggle.js';
import { navigateWithTransition } from '../utils/navigation.js';

const form = document.getElementById('login-form');
const emailInput = document.getElementById('login-email');
const passwordInput = document.getElementById('login-password');
const errorBox = form.querySelector('.form-error');
const submitButton = form.querySelector('.submit-button');
const googleLink = document.getElementById('google-link');

addPasswordToggle(passwordInput);

googleLink.href = `${API_BASE_URL}/auth/google`;

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    errorBox.hidden = true;
    submitButton.disabled = true;

    try {
        const data = await loginRequest(emailInput.value.trim(), passwordInput.value);

        setToken(data.token);
        setUser(data.user);

        navigateWithTransition(getSafeNext('index.html'));
    } catch (error) {
        errorBox.textContent = error.message;
        errorBox.hidden = false;
    } finally {
        submitButton.disabled = false;
    }
});

renderNavbar();
