import { fetchMe } from '../api/auth.api.js';
import { getToken, setUser } from './storage.js';
import { el, clear } from './dom.js';
import { navigateWithTransition } from './navigation.js';

function goToLogin() {
    const page = window.location.pathname.split('/').pop() || 'index.html';
    const next = `${page}${window.location.search}`;

    navigateWithTransition(`login.html?next=${encodeURIComponent(next)}`);
}

function showBlocked(message) {
    const main = document.querySelector('main');

    if (!main) {
        return;
    }

    clear(main);
    main.append(
        el('p', { className: 'state-message', text: message }),
        el('a', { className: 'button', text: 'Back to home', attrs: { href: 'index.html' } })
    );
}

export async function requireRole(allowedRoles, blockedMessage = 'You do not have access to this page.') {
    if (!getToken()) {
        goToLogin();
        return null;
    }

    try {
        const data = await fetchMe();

        setUser(data.user);

        if (!allowedRoles.includes(data.user.role)) {
            showBlocked(`${blockedMessage} You are logged in as ${data.user.email} with the role "${data.user.role}".`);
            return null;
        }

        return data.user;
    } catch (error) {
        if (error.status === 401) {
            goToLogin();
            return null;
        }

        showBlocked(error.message);
        return null;
    }
}
