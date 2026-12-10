import { fetchPendingProperties, recordVisit, decideVerification } from '../api/admin.api.js';
import { startAdminPage } from '../utils/adminPage.js';
import { showToast } from '../components/toast.js';
import { showConfirmDialog, showPromptDialog } from '../components/dialog.js';
import { el, clear } from '../utils/dom.js';
import { showSkeleton } from '../utils/skeleton.js';

const listRoot = document.getElementById('pending-list');

function describeVisit(result) {
    if (!result) {
        return 'No visit recorded yet';
    }

    return result === 'confirmed' ? 'Last visit: confirmed' : 'Last visit: rejected';
}

function phoneText(label, name, phone) {
    return `${label}: ${name || 'not given'}${phone ? ' · ' + phone : ''}`;
}

function createVisitForm(property) {
    const gpsSelect = el('select', {}, [
        el('option', { text: 'Yes, the pin matches the real location', attrs: { value: 'true' } }),
        el('option', { text: 'No, the pin is wrong', attrs: { value: 'false' } })
    ]);

    const resultSelect = el('select', {}, [
        el('option', { text: 'Confirmed: the property is real', attrs: { value: 'confirmed' } }),
        el('option', { text: 'Rejected: something is wrong', attrs: { value: 'rejected' } })
    ]);

    const notesInput = el('textarea', { attrs: { rows: '2', placeholder: 'What did you see?' } });
    const saveButton = el('button', { className: 'button', text: 'Save visit', attrs: { type: 'submit' } });

    const form = el('form', { className: 'inline-form' }, [
        el('label', {}, ['GPS pin', gpsSelect]),
        el('label', {}, ['Result', resultSelect]),
        el('label', {}, ['Notes', notesInput]),
        saveButton
    ]);

    form.hidden = true;

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        saveButton.disabled = true;

        try {
            await recordVisit(property.id, {
                gps_matches: gpsSelect.value === 'true',
                result: resultSelect.value,
                notes: notesInput.value.trim()
            });

            showToast('Visit saved', 'success');
            await reload();
        } catch (error) {
            showToast(error.message, 'error');
            saveButton.disabled = false;
        }
    });

    return form;
}

async function decide(property, decision) {
    let reason;

    if (decision === 'reject') {
        const answer = await showPromptDialog({ title: 'Reject this property?', message: 'Add a reason for the rejection. The owner will see this note.', confirmText: 'Reject property', danger: true, multiline: true, placeholder: 'Reason for rejection' });

        if (answer === null) {
            return;
        }

        reason = answer.trim() || undefined;
    } else if (!await showConfirmDialog({ title: 'Approve this property?', message: `Approve “${property.name}”? Its listings will go live.`, confirmText: 'Approve property' })) {
        return;
    }

    try {
        await decideVerification(property.id, decision, reason);
        showToast(decision === 'approve' ? 'Approved. The listings are live.' : 'Property rejected', 'success');
        await reload();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function createPropertyCard(property) {
    const visitForm = createVisitForm(property);

    const mapLink = el('a', {
        className: 'contact-link',
        text: `${property.latitude}, ${property.longitude} (open on a map)`,
        attrs: {
            href: `https://www.google.com/maps?q=${property.latitude},${property.longitude}`,
            target: '_blank',
            rel: 'noopener'
        }
    });

    return el('div', { className: 'property-card' }, [
        el('div', { className: 'property-card-top' }, [
            el('h3', { className: 'property-name', text: property.name }),
            el('span', {
                className: property.last_visit_result === 'rejected' ? 'chip chip-rejected' : 'chip chip-pending',
                text: describeVisit(property.last_visit_result)
            })
        ]),
        el('p', { className: 'card-meta', text: `${property.area || 'Area not set'} · ${property.listing_count} listings` }),
        el('p', { className: 'card-meta', text: phoneText('Owner', property.owner_name, property.owner_phone) }),
        el('p', { className: 'card-meta', text: `Owner email: ${property.owner_email}` }),
        el('p', { className: 'card-meta', text: phoneText('Caretaker', property.caretaker_name, property.caretaker_phone) }),
        el('p', { className: 'card-meta' }, ['GPS pin: ', mapLink]),
        el('div', { className: 'card-actions' }, [
            el('button', {
                className: 'button button-secondary',
                text: 'Record a visit',
                attrs: { type: 'button' },
                on: { click: () => { visitForm.hidden = !visitForm.hidden; } }
            }),
            el('button', {
                className: 'button',
                text: 'Approve',
                attrs: { type: 'button' },
                on: { click: () => decide(property, 'approve') }
            }),
            el('button', {
                className: 'button button-danger',
                text: 'Reject',
                attrs: { type: 'button' },
                on: { click: () => decide(property, 'reject') }
            })
        ]),
        visitForm
    ]);
}

async function reload() {
    showSkeleton(listRoot, { count: 3, variant: 'property' });
    try {
        const properties = await fetchPendingProperties();

        clear(listRoot);

        if (properties.length === 0) {
            listRoot.append(el('p', { className: 'state-message', text: 'Nothing is waiting. Every property is verified.' }));
            return;
        }

        listRoot.append(el('div', { className: 'property-grid' }, properties.map(createPropertyCard)));
    } catch (error) {
        clear(listRoot);
        listRoot.append(el('p', { className: 'state-message', text: error.message }));
    }
}

async function init() {
    const user = await startAdminPage();

    if (user) {
        reload();
    }
}

init();
