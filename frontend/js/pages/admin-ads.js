import { fetchAllAds, createAd, updateAd, deleteAd } from '../api/admin.api.js';
import { startAdminPage } from '../utils/adminPage.js';
import { showToast } from '../components/toast.js';
import { showConfirmDialog } from '../components/dialog.js';
import { el, clear } from '../utils/dom.js';
import { showSkeleton } from '../utils/skeleton.js';

const form = document.querySelector('.form-card');
const nameInput = document.getElementById('ad-name');
const imageInput = document.getElementById('ad-image');
const linkInput = document.getElementById('ad-link');
const placementInput = document.getElementById('ad-placement');
const startInput = document.getElementById('ad-start');
const endInput = document.getElementById('ad-end');
const errorBox = form.querySelector('.form-error');
const submitButton = form.querySelector('.submit-button');
const listRoot = document.getElementById('ad-list');

async function runAction(action, message) {
    try {
        await action();
        showToast(message, 'success');
        await loadAds();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function createAdRow(ad) {
    const dates = `${ad.start_date}${ad.end_date ? ' to ' + ad.end_date : ' (no end date)'}`;

    return el('div', { className: 'listing-row' }, [
        el('div', { className: 'ad-info' }, [
            el('img', { className: 'thumb', attrs: { src: ad.image_url, alt: ad.business_name } }),
            el('div', {}, [
                el('h3', { className: 'listing-row-title', text: ad.business_name }),
                el('p', { className: 'card-meta', text: `${ad.placement} · ${dates}` }),
                el('span', {
                    className: ad.is_active ? 'chip chip-verified' : 'chip chip-muted',
                    text: ad.is_active ? 'Active' : 'Paused'
                })
            ])
        ]),
        el('div', { className: 'card-actions' }, [
            el('button', {
                className: 'button button-secondary',
                text: ad.is_active ? 'Pause' : 'Activate',
                attrs: { type: 'button' },
                on: { click: () => runAction(() => updateAd(ad.id, { is_active: !ad.is_active }), ad.is_active ? 'Ad paused' : 'Ad activated') }
            }),
            el('button', {
                className: 'button button-danger',
                text: 'Delete',
                attrs: { type: 'button' },
                on: {
                    click: async () => {
                        if (await showConfirmDialog({ title: 'Delete this ad?', message: `Delete the ad for ${ad.business_name}? This cannot be undone.`, confirmText: 'Delete ad', danger: true })) {
                            await runAction(() => deleteAd(ad.id), 'Ad deleted');
                        }
                    }
                }
            })
        ])
    ]);
}

async function loadAds() {
    showSkeleton(listRoot, { count: 3, variant: 'row' });
    try {
        const ads = await fetchAllAds();

        clear(listRoot);

        if (ads.length === 0) {
            listRoot.append(el('p', { className: 'state-message', text: 'No ads yet.' }));
            return;
        }

        listRoot.append(...ads.map(createAdRow));
    } catch (error) {
        clear(listRoot);
        listRoot.append(el('p', { className: 'state-message', text: error.message }));
    }
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    errorBox.hidden = true;
    submitButton.disabled = true;

    const body = {
        business_name: nameInput.value.trim(),
        image_url: imageInput.value.trim()
    };

    if (linkInput.value.trim() !== '') {
        body.link_url = linkInput.value.trim();
    }

    if (placementInput.value.trim() !== '') {
        body.placement = placementInput.value.trim();
    }

    if (startInput.value !== '') {
        body.start_date = startInput.value;
    }

    if (endInput.value !== '') {
        body.end_date = endInput.value;
    }

    try {
        await createAd(body);
        form.reset();
        showToast('Ad created', 'success');
        await loadAds();
    } catch (error) {
        errorBox.textContent = error.message;
        errorBox.hidden = false;
    } finally {
        submitButton.disabled = false;
    }
});

async function init() {
    const user = await startAdminPage();

    if (user) {
        loadAds();
    }
}

init();
