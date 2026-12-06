import { el } from '../utils/dom.js';

let container = null;

function getContainer() {
    if (!container) {
        container = el('div', { className: 'toast-container' });
        document.body.append(container);
    }

    return container;
}

export function showToast(message, type = 'info') {
    const toast = el('div', { className: `toast toast-${type}`, text: message });

    getContainer().append(toast);

    setTimeout(() => toast.remove(), 3500);
}