import { fetchMe } from '../api/auth.api.js';
import { setToken, setUser, clearSession } from '../utils/storage.js';

const message = document.getElementById('callback-message');

async function finishLogin() {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get('token');

    if (!token) {
        message.textContent = 'Sign-in did not finish. Please try again.';
        return;
    }

    setToken(token);
    history.replaceState(null, '', window.location.pathname);

    try {
        const data = await fetchMe();
        setUser(data.user);
        window.location.href = 'index.html';
    } catch (error) {
        clearSession();
        message.textContent = error.message;
    }
}

finishLogin();