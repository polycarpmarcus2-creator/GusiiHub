import { startAdminPage } from '../utils/adminPage.js';
import { el, clear } from '../utils/dom.js';
import { showSkeleton } from '../utils/skeleton.js';
import { showToast } from '../components/toast.js';
import {
    fetchMissionLeads, addMissionLead, addMissionVideoLead, analyzeMissionFrames, reviewMissionLead,
    fetchMissionInquiries, updateMissionInquiry, fetchMissionSources, addMissionSource, reviewMissionSource
} from '../api/mission.api.js';

const form = document.getElementById('mission-lead-form');
const leadRoot = document.getElementById('mission-lead-list');
const inquiryRoot = document.getElementById('mission-inquiry-list');
const errorBox = document.getElementById('mission-form-error');
const sourceForm = document.getElementById('mission-source-form');
const sourceRoot = document.getElementById('mission-source-list');
const sourceError = document.getElementById('mission-source-error');
const videoInput = document.getElementById('mission-video');
const extractButton = document.getElementById('mission-extract-video');
const analyzeButton = document.getElementById('mission-analyze-ai');
const consentInput = document.getElementById('mission-ai-consent');
const videoStatus = document.getElementById('mission-video-status');
const frameRoot = document.getElementById('mission-video-frames');
let extractedFrames = [];

function clearExtractedFrames() {
    for (const frame of extractedFrames) URL.revokeObjectURL(frame.previewUrl);
    extractedFrames = [];
    frameRoot.replaceChildren();
    analyzeButton.disabled = true;
}

function renderFrames() {
    frameRoot.replaceChildren();
    extractedFrames.forEach((frame, index) => {
        const card = el('div', { className: 'mission-frame-option' });
        const image = el('img', { attrs: { src: frame.previewUrl, alt: `Video frame ${index + 1}` } });
        const checkbox = el('input', { attrs: { type: 'checkbox', 'aria-label': `Use frame ${index + 1} as a property photo` } });
        checkbox.checked = frame.selected;
        checkbox.addEventListener('change', () => {
            frame.selected = checkbox.checked;
            analyzeButton.disabled = !extractedFrames.some(item => item.selected);
        });
        card.append(image, el('label', {}, [checkbox, document.createTextNode(`Use frame ${index + 1}`)]));
        frameRoot.append(card);
    });
    analyzeButton.disabled = !extractedFrames.some(frame => frame.selected);
}

function seekTo(video, time) {
    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('The video could not be scanned. Try another file.')), 10000);
        video.addEventListener('seeked', () => { clearTimeout(timeout); resolve(); }, { once: true });
        video.currentTime = time;
    });
}

function canvasFrame(video, index) {
    const scale = Math.min(1, 768 / video.videoWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve, reject) => canvas.toBlob(blob => {
        if (!blob) return reject(new Error('Could not extract a frame from the video'));
        const file = new File([blob], `mission-frame-${index + 1}.jpg`, { type: 'image/jpeg' });
        resolve({ file, previewUrl: URL.createObjectURL(blob), selected: true });
    }, 'image/jpeg', 0.76));
}

videoInput.addEventListener('change', () => {
    clearExtractedFrames();
    videoStatus.textContent = '';
    extractButton.disabled = !videoInput.files?.[0];
});

extractButton.addEventListener('click', async () => {
    const file = videoInput.files?.[0];
    if (!file) return;
    clearExtractedFrames();
    if (file.size > 100 * 1024 * 1024) {
        videoStatus.textContent = 'Choose a video smaller than 100 MB.';
        return;
    }
    extractButton.disabled = true;
    videoStatus.textContent = 'Reading video and extracting sample frames…';
    const video = document.createElement('video');
    const sourceUrl = URL.createObjectURL(file);
    video.preload = 'metadata';
    video.muted = true;
    video.src = sourceUrl;
    try {
        await new Promise((resolve, reject) => {
            video.addEventListener('loadedmetadata', resolve, { once: true });
            video.addEventListener('error', () => reject(new Error('This video format could not be read by your browser.')), { once: true });
        });
        if (!Number.isFinite(video.duration) || video.duration <= 0 || video.duration > 120) {
            throw new Error('Choose a video that is 2 minutes or shorter.');
        }
        const count = Math.min(8, Math.max(1, Math.ceil(video.duration / 12)));
        const times = Array.from({ length: count }, (_, index) => count === 1
            ? video.duration / 2
            : Math.min(video.duration - 0.15, 0.15 + index * (video.duration - 0.3) / (count - 1)));
        for (let index = 0; index < times.length; index++) {
            await seekTo(video, times[index]);
            extractedFrames.push(await canvasFrame(video, index));
        }
        renderFrames();
        videoStatus.textContent = `${extractedFrames.length} frames extracted. Choose clear property views before AI analysis.`;
    } catch (error) {
        clearExtractedFrames();
        videoStatus.textContent = error.message;
    } finally {
        URL.revokeObjectURL(sourceUrl);
        extractButton.disabled = false;
        video.removeAttribute('src');
        video.load();
    }
});

analyzeButton.addEventListener('click', async () => {
    const selected = extractedFrames.filter(frame => frame.selected).map(frame => frame.file);
    if (!selected.length) return;
    if (!consentInput.checked) {
        videoStatus.textContent = 'Confirm that you have permission to process these frames through the configured AI service.';
        return;
    }
    analyzeButton.disabled = true;
    videoStatus.textContent = 'AI is reading the selected frames. This may take a few seconds…';
    try {
        const selectedItems = extractedFrames.filter(frame => frame.selected);
        const result = await analyzeMissionFrames(selected);
        const details = result.details || {};
        document.getElementById('mission-title').value = details.title || '';
        document.getElementById('mission-type').value = details.house_type || '';
        document.getElementById('mission-area').value = details.area || '';
        document.getElementById('mission-rent').value = details.rent_amount ?? '';
        document.getElementById('mission-poster').value = details.poster_name || '';
        document.getElementById('mission-contact').value = details.poster_contact || '';
        document.getElementById('mission-description').value = details.description || '';
        if (Array.isArray(details.recommended_frame_indexes) && details.recommended_frame_indexes.length) {
            const recommended = new Set(details.recommended_frame_indexes);
            extractedFrames.forEach(frame => { frame.selected = false; });
            selectedItems.forEach((frame, index) => { frame.selected = recommended.has(index); });
            renderFrames();
        }
        videoStatus.textContent = `${result.provider} prepared a draft. Review and correct every field, then save it as an unverified lead.`;
    } catch (error) {
        videoStatus.textContent = `${error.message} You can still fill the form manually.`;
    } finally {
        analyzeButton.disabled = !extractedFrames.some(frame => frame.selected);
    }
});

function leadCard(lead) {
    const status = `${lead.verification_status} · ${lead.availability_status}${lead.is_published ? ' · public' : ''}`;
    const photos = Array.isArray(lead.image_urls) ? lead.image_urls.filter(url => typeof url === 'string') : [];
    const row = el('article', { className: 'property-card mission-lead-card' });
    row.append(el('div', { className: 'property-card-top' }, [
        el('h3', { className: 'property-name', text: lead.title }),
        el('span', { className: `chip ${lead.verification_status === 'verified' ? 'chip-verified' : lead.verification_status === 'rejected' ? 'chip-rejected' : 'chip-pending'}`, text: status })
    ]));
    if (photos.length) {
        let activePhoto = 0;
        const image = el('img', { className: 'mission-thumb', attrs: { src: photos[0], alt: `${lead.title} photo 1 of ${photos.length}`, loading: 'lazy' } });
        const gallery = el('div', { className: 'mission-gallery' }, [image]);
        if (photos.length > 1) {
            const count = el('span', { className: 'mission-gallery-count', text: `1 / ${photos.length}` });
            const showPhoto = (step) => {
                activePhoto = (activePhoto + step + photos.length) % photos.length;
                image.src = photos[activePhoto];
                image.alt = `${lead.title} photo ${activePhoto + 1} of ${photos.length}`;
                count.textContent = `${activePhoto + 1} / ${photos.length}`;
            };
            gallery.append(
                el('button', { className: 'mission-gallery-arrow mission-gallery-prev', text: '‹', attrs: { type: 'button', 'aria-label': 'Previous photo' }, on: { click: () => showPhoto(-1) } }),
                el('button', { className: 'mission-gallery-arrow mission-gallery-next', text: '›', attrs: { type: 'button', 'aria-label': 'Next photo' }, on: { click: () => showPhoto(1) } }),
                count
            );
        }
        row.append(gallery);
    }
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
    const publishBlocked = !lead.is_published && (lead.verification_status !== 'verified' || lead.availability_status !== 'vacant');
    const publishButton = el('button', {
        className: 'button button-secondary',
        text: lead.is_published ? 'Unpublish' : 'Publish',
        attrs: { type: 'button' },
        on: { click: () => act(() => reviewMissionLead(lead.id, { is_published: !lead.is_published })) }
    });
    publishButton.disabled = publishBlocked;
    actions.append(
        el('button', { className: 'button button-secondary', text: 'Confirm vacant', attrs: { type: 'button' }, on: { click: () => act(() => reviewMissionLead(lead.id, { verification_status: 'verified', availability_status: 'vacant' })) } }),
        el('button', { className: 'button button-secondary', text: 'Mark occupied', attrs: { type: 'button' }, on: { click: () => act(() => reviewMissionLead(lead.id, { availability_status: 'occupied', is_published: false })) } }),
        publishButton,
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

function sourceRow(source) {
    const row = el('article', { className: 'listing-row mission-source-row' });
    const details = el('div', {}, [
        el('strong', { text: `${source.source_platform} post · ${source.status}` }),
        el('p', {}, [el('a', { text: source.source_url, attrs: { href: source.source_url, target: '_blank', rel: 'noopener noreferrer' } })]),
        el('small', { className: 'muted', text: `Saved ${new Date(source.created_at).toLocaleString()}` })
    ]);
    const status = el('select', { attrs: { 'aria-label': `Review status for saved ${source.source_platform} post` } });
    for (const value of ['new', 'reviewed', 'converted', 'rejected']) {
        const option = el('option', { text: value, attrs: { value } });
        option.selected = value === source.status;
        status.append(option);
    }
    status.addEventListener('change', () => act(() => reviewMissionSource(source.id, { status: status.value })));
    row.append(details, status);
    return row;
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
    showSkeleton(leadRoot, { count: 3, variant: 'property' });
    showSkeleton(inquiryRoot, { count: 3, variant: 'row' });
    showSkeleton(sourceRoot, { count: 3, variant: 'row' });
    try {
        const [leadsResult, inquiriesResult, sourcesResult] = await Promise.allSettled([
            fetchMissionLeads(), fetchMissionInquiries(), fetchMissionSources()
        ]);
        clear(leadRoot);
        clear(inquiryRoot);
        if (leadsResult.status === 'fulfilled') {
            const leads = leadsResult.value;
            leadRoot.append(...(leads.length ? leads.map(leadCard) : [el('p', { className: 'state-message', text: 'No leads yet. Add one above from a post you have permission to use.' })]));
        } else leadRoot.append(el('p', { className: 'state-message', text: leadsResult.reason.message }));
        if (inquiriesResult.status === 'fulfilled') {
            const inquiries = inquiriesResult.value;
            inquiryRoot.append(...(inquiries.length ? inquiries.map(inquiryRow) : [el('p', { className: 'state-message', text: 'No student inquiries yet.' })]));
        } else inquiryRoot.append(el('p', { className: 'state-message', text: inquiriesResult.reason.message }));
        clear(sourceRoot);
        if (sourcesResult.status === 'fulfilled') {
            const sources = sourcesResult.value;
            sourceRoot.append(...(sources.length ? sources.map(sourceRow) : [el('p', { className: 'state-message', text: 'No social post links saved yet.' })]));
        } else sourceRoot.append(el('p', { className: 'state-message', text: `Saved links are unavailable until the Mission source-links SQL migration is applied: ${sourcesResult.reason.message}` }));
    } catch (error) {
        clear(leadRoot);
        leadRoot.append(el('p', { className: 'state-message', text: error.message }));
    }
}

sourceForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    sourceError.hidden = true;
    const submit = sourceForm.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
        await addMissionSource({
            source_platform: document.getElementById('mission-source-platform').value,
            source_url: document.getElementById('mission-source-url').value.trim()
        });
        sourceForm.reset();
        document.getElementById('mission-source-platform').value = 'tiktok';
        showToast('Post link saved to the private Mission inbox', 'success');
        await load();
    } catch (error) {
        sourceError.textContent = error.message;
        sourceError.hidden = false;
    } finally {
        submit.disabled = false;
    }
});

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
    const selectedFrames = extractedFrames.filter(frame => frame.selected).map(frame => frame.file);
    if (selectedFrames.length && !consentInput.checked) {
        errorBox.textContent = 'Confirm you have permission to use these property photos before saving them.';
        errorBox.hidden = false;
        return;
    }
    submit.disabled = true;
    try {
        if (selectedFrames.length) await addMissionVideoLead(body, selectedFrames);
        else await addMissionLead(body);
        form.reset();
        clearExtractedFrames();
        videoStatus.textContent = '';
        extractButton.disabled = true;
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
