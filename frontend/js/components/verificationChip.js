import { el } from '../utils/dom.js';

export function createVerificationChip(property) {
    if (property.is_verified) {
        return el('span', { className: 'chip chip-verified', text: 'Verified and live' });
    }

    if (property.last_visit_result === 'rejected') {
        return el('span', { className: 'chip chip-rejected', text: 'Not approved' });
    }

    return el('span', { className: 'chip chip-pending', text: 'Waiting for a visit' });
}