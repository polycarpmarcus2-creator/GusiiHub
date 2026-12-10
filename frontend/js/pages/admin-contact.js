import { fetchContactMessages, updateContactMessage } from '../api/admin.api.js';
import { startAdminPage } from '../utils/adminPage.js';
import { el, clear } from '../utils/dom.js';
import { showToast } from '../components/toast.js';
import { showSkeleton } from '../utils/skeleton.js';

const listRoot = document.getElementById('admin-contact-list');
const filter = document.getElementById('contact-status-filter');

function replyLinks(message) {
    const links = [el('a', { className: 'button button-secondary', text: 'Reply by email', attrs: { href: `mailto:${message.email}?subject=${encodeURIComponent(`GusiiHub: ${message.topic}`)}` } })];
    if (message.phone) {
        const digits = message.phone.replace(/\D/g, '');
        if (digits) links.push(el('a', { className: 'button button-secondary', text: 'Reply on WhatsApp', attrs: { href: `https://wa.me/${digits}?text=${encodeURIComponent(`Hello ${message.name}, GusiiHub is following up on your message.`)}`, target: '_blank', rel: 'noopener noreferrer' } }));
    }
    return links;
}

function messageCard(message) {
    const statusSelect = el('select', { attrs: { 'aria-label': `Status for message from ${message.name}` } });
    for (const [value, label] of [['new', 'New'], ['in_progress', 'In progress'], ['resolved', 'Resolved']]) {
        const option = el('option', { text: label, attrs: { value } });
        option.selected = message.status === value;
        statusSelect.append(option);
    }
    const note = el('textarea', { attrs: { rows: '2', maxlength: '1000', placeholder: 'Private admin note (optional)', 'aria-label': 'Private admin note' } });
    note.value = message.admin_note || '';
    const save = el('button', { className: 'button', text: 'Save update', attrs: { type: 'submit' } });
    const form = el('form', { className: 'admin-contact-update' }, [statusSelect, note, save]);
    form.addEventListener('submit', async event => {
        event.preventDefault();
        save.disabled = true;
        try {
            await updateContactMessage(message.id, { status: statusSelect.value, admin_note: note.value.trim() });
            showToast('Contact message updated', 'success');
            await loadMessages();
        } catch (error) {
            showToast(error.message, 'error');
            save.disabled = false;
        }
    });
    return el('article', { className: 'property-card admin-contact-card' }, [
        el('div', { className: 'property-card-top' }, [el('h2', { className: 'property-name', text: message.topic.replace('_', ' ') }), el('span', { className: `chip ${message.status === 'new' ? 'chip-pending' : message.status === 'resolved' ? 'chip-verified' : 'chip-muted'}`, text: message.status.replace('_', ' ') })]),
        el('p', { className: 'card-meta', text: `From ${message.name} · ${message.email}${message.phone ? ` · ${message.phone}` : ''}` }),
        el('p', { className: 'card-meta', text: new Date(message.created_at).toLocaleString() }),
        el('p', { className: 'admin-contact-message', text: message.message }),
        el('div', { className: 'card-actions' }, replyLinks(message)),
        form
    ]);
}

async function loadMessages() {
    showSkeleton(listRoot, { count: 3, variant: 'property' });
    try {
        const result = await fetchContactMessages({ status: filter.value, limit: 100 });
        clear(listRoot);
        if (!result.data.length) {
            listRoot.append(el('p', { className: 'state-message', text: 'No messages in this view.' }));
            return;
        }
        listRoot.append(el('div', { className: 'admin-contact-grid' }, result.data.map(messageCard)));
    } catch (error) {
        clear(listRoot);
        listRoot.append(el('p', { className: 'state-message', text: `${error.message} If the contact_messages table has not been created yet, apply the GusiiHub contact messages migration.` }));
    }
}

filter.addEventListener('change', loadMessages);
startAdminPage().then(user => { if (user) loadMessages(); });
