import { startAdminPage } from '../utils/adminPage.js';
import { el, clear } from '../utils/dom.js';
import { showToast } from '../components/toast.js';
import {
    fetchMissionLeads, addMissionLead, reviewMissionLead,
    fetchMissionInquiries, updateMissionInquiry
} from '../api/mission.api.js';

const form = document.getElementById('mission-lead-form');
const leadRoot = document.getElementById('mission-lead-list');
const inquiryRoot = document.getElementById('mission-inquiry-list');
const errorBox = document.getElementById('mission-form-error');

function leadCard(lead) {
    const status = `${lead.verification_status} · ${lead.availability_status}${lead.is_published ? ' · public' : ''}`;
    const photo = lead.image_urls?.[0];
    const row = el('article', { className: 'property-card mission-lead-card' });
    row.append(el('div', { className: 'property-card-top' }, [
        el('h3', { className: 'property-name', text: lead.title }),
        el('span', { className: `chip ${lead.verification_status === 'verified' ? 'chip-verified' : lead.verification_status === 'rejected' ? 'chip-rejected' : 'chip-pending'}`, text: status })
    ]));
    if (photo) row.append(el('img', { className: 'mission-thumb', attrs: { src: photo, alt: lead.title, loading: 'lazy' } }));
    row.append(el('p', { className: 'card-meta', text: `${lead.house_type} · ${lead.area} · KSh ${Number(lead.rent_amount).toLocaleString()} / month` }));
    if (lead.possible_duplicate) row.append(el('p', { className: 'notice', text: 'Possible duplicate: check its phone, photos, area and rent before publishing.' }));
    row.append(el('p', { text: lead.description || 'No description provided.' }));
    row.append(el('div', { className: 'mission-private' }, [
        el('strong', { text: 'Admin only · poster contact' }),
        el('p', { text: `${lead.poster_name || 'Poster name not provided'} · ${lead.poster_contact}` }),
        lead.source_url ? el('a', { text: `Original ${lead.source_platform} post`, attrs: { href: lead.source_url, target: '_blank', rel: 'noopener noreferrer' } }) : el('span', { text: `Source: ${lead.source_platform}` }),
        lead.admin_notes ? el('p', { className: 'muted', text: `Note: ${lead.admin_notes}` }) : null,
        el('p', { className: 'muted', text: `${lead.inquiry_count || 0} student inquiries` })
    ]));
    const actions = el('div', { className: 'card-actions' });
    actions.append(
        el('button', { className: 'button button-secondary', text: 'Confirm vacant', attrs: { type: 'button' }, on: { click: () => act(() => reviewMissionLead(lead.id, { verification_status: 'verified', availability_status: 'vacant' })) } }),
        el('button', { className: 'button button-secondary', text: 'Mark occupied', attrs: { type: 'button' }, on: { click: () => act(() => reviewMissionLead(lead.id, { availability_status: 'occupied', is_published: false })) } }),
        el('button', { className: 'button button-secondary', text: lead.is_published ? 'Unpublish' : 'Publish', attrs: { type: 'button', disabled: !lead.is_published && (lead.verification_status !== 'verified' || lead.availability_status !== 'vacant') }, on: { click: () => act(() => reviewMissionLead(lead.id, { is_published: !lead.is_published })) } }),
        el('button', { className: 'button button-danger', text: 'Reject', attrs: { type: 'button' }, on: { click: () => act(() => reviewMissionLead(lead.id, { verification_status: 'rejected', is_published: false })) } })
    );
    row.append(actions);
    return row;
}

function inquiryRow(inquiry) {
    const root = el('article', { className: 'listing-row mission-inquiry-row' });
    root.append(el('div', {}, [
        el('h3', { className: 'listing-row-title', text: inquiry.listing_title }),
        el('p', { text: `Student: ${inquiry.tenant_name} · ${inquiry.tenant_phone}` }),
        el('p', { text: `Poster: ${inquiry.poster_name || 'Unknown'} · ${inquiry.poster_contact}` }),
        inquiry.message ? el('p', { className: 'muted', text: inquiry.message }) : null,
        el('span', { className: 'chip chip-muted', text: inquiry.status })
    ]));
    const select = el('select', { attrs: { 'aria-label': 'Inquiry status' } });
    for (const status of ['new', 'contacted', 'closed']) {
        const option = el('option', { text: status, attrs: { value: status } });
        option.selected = status === inquiry.status;
        select.append(option);
    }
    select.addEventListener('change', () => act(() => updateMissionInquiry(inquiry.id, select.value)));
    root.append(select);
    return root;
}

async function act(action) {
    try {
        await action();
        await load();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function load() {
    try {
        const [leads, inquiries] = await Promise.all([fetchMissionLeads(), fetchMissionInquiries()]);
        clear(leadRoot);
        clear(inquiryRoot);
        leadRoot.append(...(leads.length ? leads.map(leadCard) : [el('p', { className: 'state-message', text: 'No leads yet. Add one above from a post you have permission to use.' })]));
        inquiryRoot.append(...(inquiries.length ? inquiries.map(inquiryRow) : [el('p', { className: 'state-message', text: 'No student inquiries yet.' })]));
    } catch (error) {
        clear(leadRoot);
        leadRoot.append(el('p', { className: 'state-message', text: error.message }));
    }
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.hidden = true;
    const images = document.getElementById('mission-images').value.split(/\r?\n/).map(value => value.trim()).filter(Boolean);
    const body = {
        title: document.getElementById('mission-title').value.trim(),
        house_type: document.getElementById('mission-type').value.trim(),
        area: document.getElementById('mission-area').value.trim(),
        rent_amount: document.getElementById('mission-rent').value,
        source_platform: document.getElementById('mission-platform').value,
        source_url: document.getElementById('mission-source').value.trim(),
        poster_name: document.getElementById('mission-poster').value.trim(),
        poster_contact: document.getElementById('mission-contact').value.trim(),
        description: document.getElementById('mission-description').value.trim(),
        image_urls: images,
        admin_notes: document.getElementById('mission-notes').value.trim()
    };
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
        await addMissionLead(body);
        form.reset();
        showToast('Unverified lead saved privately', 'success');
        await load();
    } catch (error) {
        errorBox.textContent = error.message;
        errorBox.hidden = false;
    } finally {
        submit.disabled = false;
    }
});

const user = await startAdminPage();
if (user) await load();
