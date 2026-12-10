import { submitMarketplaceItem } from '../api/marketplace.api.js';
import { renderNavbar } from '../components/navbar.js';
import { el, clear } from '../utils/dom.js';
import { requireRole } from '../utils/guard.js';
import { navigateWithTransition } from '../utils/navigation.js';

const form = document.getElementById('marketplace-sell-form');
const filesInput = document.getElementById('item-photos');
const preview = document.getElementById('marketplace-photo-preview');
const status = document.getElementById('marketplace-sell-status');
const button = document.getElementById('marketplace-submit');
const allowedRoles = ['tenant', 'landlord', 'caretaker', 'admin'];

renderNavbar();
requireRole(allowedRoles).then(user => {
    if (user && !document.getElementById('seller-name').value) document.getElementById('seller-name').value = user.full_name || '';
});

filesInput.addEventListener('change', () => {
    clear(preview);
    const files = Array.from(filesInput.files || []);
    if (files.length > 2) {
        status.dataset.state = 'error';
        status.textContent = 'Choose one or two photos.';
        filesInput.value = '';
        return;
    }
    for (const file of files) {
        if (file.size > 5 * 1024 * 1024) {
            status.dataset.state = 'error';
            status.textContent = 'Each photo must be 5 MB or smaller.';
            filesInput.value = '';
            clear(preview);
            return;
        }
        const image = el('img', { attrs: { src: URL.createObjectURL(file), alt: `Preview of ${file.name}` } });
        preview.append(el('div', { className: 'marketplace-preview-tile' }, [image, el('span', { text: file.name })]));
    }
    status.textContent = '';
});

form.addEventListener('submit', async event => {
    event.preventDefault();
    const files = Array.from(filesInput.files || []);
    if (!files.length || files.length > 2) {
        status.dataset.state = 'error'; status.textContent = 'Upload one or two photos.'; return;
    }
    const body = new FormData(form);
    button.disabled = true;
    status.dataset.state = 'loading'; status.textContent = 'Uploading your photos and sending your item for review…';
    try {
        const result = await submitMarketplaceItem(body);
        status.dataset.state = 'success'; status.textContent = result.message;
        form.reset(); clear(preview);
        window.setTimeout(() => { navigateWithTransition('my-marketplace.html'); }, 900);
    } catch (error) {
        status.dataset.state = 'error'; status.textContent = error.message;
    } finally {
        button.disabled = false;
    }
});
