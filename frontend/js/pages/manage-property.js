import {
    fetchLandlordDashboard, fetchPropertyListings, fetchPropertyPhotos, setListingStatus,
    updateListing, deleteListing, deleteProperty, uploadPropertyPhoto, deleteListingPhoto
} from '../api/landlord.api.js';
import { renderNavbar } from '../components/navbar.js';
import { createVerificationChip } from '../components/verificationChip.js';
import { showToast } from '../components/toast.js';
import { showConfirmDialog } from '../components/dialog.js';
import { requireRole } from '../utils/guard.js';
import { el, clear } from '../utils/dom.js';
import { formatMoney } from '../utils/format.js';
import { navigateWithTransition } from '../utils/navigation.js';

const root = document.getElementById('manage-root');
const propertyId = new URLSearchParams(window.location.search).get('id');

const headerArea = el('div');
const listingArea = el('div');

async function runAction(action, successMessage) {
    try {
        await action();
        showToast(successMessage, 'success');
        await loadListings();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function changeRent(listing) {
    const dialog = el('dialog', { className: 'rent-edit-dialog', attrs: { 'aria-labelledby': 'rent-edit-title' } });
    const form = el('form', { className: 'rent-edit-card' });
    const input = el('input', {
        attrs: { type: 'number', min: '0', step: '0.01', required: '', value: String(listing.rent_amount), 'aria-label': 'New monthly rent in Kenyan shillings' }
    });
    const error = el('p', { className: 'rent-edit-error', attrs: { role: 'alert', hidden: '' } });
    const cancel = el('button', { className: 'button button-secondary', text: 'Cancel', attrs: { type: 'button' } });
    const save = el('button', { className: 'button', text: 'Save new rent', attrs: { type: 'submit' } });

    form.append(
        el('div', { className: 'rent-edit-heading' }, [
            el('span', { className: 'rent-edit-icon', attrs: { 'aria-hidden': 'true' } }, [el('i', { className: 'fa-solid fa-money-bill-wave' })]),
            el('div', {}, [
                el('h2', { text: 'Update monthly rent', attrs: { id: 'rent-edit-title' } }),
                el('p', { className: 'muted', text: listing.title })
            ])
        ]),
        el('label', { className: 'rent-edit-label', text: 'New rent (KSh) per month' }),
        input,
        error,
        el('div', { className: 'rent-edit-actions' }, [cancel, save])
    );
    dialog.append(form);
    document.body.append(dialog);
    cancel.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    form.addEventListener('submit', async event => {
        event.preventDefault();
        const rent = Number(input.value);
        if (input.value.trim() === '' || !Number.isFinite(rent) || rent < 0) {
            error.textContent = 'Enter a valid rent of KSh 0 or more.';
            error.hidden = false;
            input.focus();
            return;
        }
        save.disabled = true;
        cancel.disabled = true;
        error.hidden = true;
        try {
            await updateListing(listing.id, { rent_amount: rent });
            dialog.close();
            showToast('Rent updated successfully', 'success');
            await loadListings();
        } catch (requestError) {
            error.textContent = requestError.message;
            error.hidden = false;
            save.disabled = false;
            cancel.disabled = false;
        }
    });
    dialog.showModal();
    input.focus();
}

async function removeThisListing(listing) {
    if (!await showConfirmDialog({ title: 'Delete this listing?', message: `Delete “${listing.title}”? This cannot be undone.`, confirmText: 'Delete listing', danger: true })) {
        return;
    }

    runAction(() => deleteListing(listing.id), 'Listing deleted');
}

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

async function preparePhotoForUpload(file) {
    if (file.size <= MAX_PHOTO_SIZE) {
        return { file, optimized: false };
    }

    let image;

    try {
        image = await createImageBitmap(file);
    } catch (error) {
        throw new Error('This image could not be opened. Try saving it as JPG, PNG, or WebP.');
    }

    try {
        const maxDimension = Math.max(image.width, image.height);
        const baseScale = Math.min(1, 2560 / maxDimension);
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        if (!context) {
            throw new Error('This browser could not prepare the image for upload.');
        }

        const qualityLevels = [0.9, 0.82, 0.74];

        for (let attempt = 0; attempt < 12; attempt += 1) {
            const scale = baseScale * Math.pow(0.85, Math.floor(attempt / qualityLevels.length));
            canvas.width = Math.max(1, Math.round(image.width * scale));
            canvas.height = Math.max(1, Math.round(image.height * scale));
            context.drawImage(image, 0, 0, canvas.width, canvas.height);

            const quality = qualityLevels[attempt % qualityLevels.length];
            const blob = await new Promise((resolve) => {
                canvas.toBlob(resolve, 'image/webp', quality);
            });

            if (!blob || blob.type !== 'image/webp') {
                throw new Error('This browser could not optimize the image. Choose a photo under 5 MB or try a newer browser.');
            }

            if (blob.size <= MAX_PHOTO_SIZE) {
                const baseName = file.name.replace(/\.[^.]+$/, '');
                return {
                    file: new File([blob], baseName + '.webp', { type: 'image/webp' }),
                    optimized: true
                };
            }
        }

        throw new Error('This image could not be reduced below 5 MB. Choose a smaller image.');
    } finally {
        image.close();
    }
}

function createSharedPhotoManager(propertyId, photos, title, description, listingTypeId = null) {
    const photoGrid = el('div', { className: 'listing-photo-grid' });
    const uploadButton = el('button', {
        className: 'button',
        text: 'Upload photo',
        attrs: { type: 'submit' }
    });
    uploadButton.disabled = photos.length >= 5;

    if (photos.length === 0) {
        photoGrid.append(el('p', { className: 'card-meta', text: 'No photos uploaded yet.' }));
    } else {
        for (const photo of photos) {
            const removeButton = el('button', {
                className: 'button button-danger',
                text: 'Remove',
                attrs: { type: 'button' },
                on: {
                    click: async () => {
                        if (!await showConfirmDialog({ title: 'Remove shared photo?', message: 'It will disappear from every unit using this gallery.', confirmText: 'Remove photo', danger: true })) {
                            return;
                        }

                        try {
                            await deleteListingPhoto(photo.id);
                            showToast('Photo removed', 'success');
                            await loadListings();
                        } catch (error) {
                            showToast(error.message, 'error');
                        }
                    }
                }
            });

            photoGrid.append(el('div', { className: 'listing-photo-card' }, [
                el('img', {
                    className: 'listing-photo',
                    attrs: { src: photo.image_url, alt: photo.photo_type + ' shared photo', loading: 'lazy' }
                }),
                removeButton
            ]));
        }
    }

    const fileInput = el('input', {
        attrs: { type: 'file', accept: 'image/jpeg,image/png,image/webp', required: true }
    });
    const uploadForm = el('form', { className: 'photo-upload-form' }, [
        el('label', {}, ['Choose image ', fileInput]),
        uploadButton
    ]);

    uploadForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const file = fileInput.files[0];
        if (!file) {
            showToast('Choose an image to upload', 'error');
            return;
        }

        uploadButton.disabled = true;
        uploadButton.textContent = 'Preparing photo...';

        try {
            const prepared = await preparePhotoForUpload(file);
            uploadButton.textContent = 'Uploading...';
            await uploadPropertyPhoto(propertyId, prepared.file, listingTypeId);
            showToast(prepared.optimized ? 'Large photo optimized and uploaded' : 'Photo uploaded', 'success');
            await loadListings();
        } catch (error) {
            showToast(error.message, 'error');
            uploadButton.disabled = false;
        } finally {
            uploadButton.textContent = 'Upload photo';
        }
    });

    return el('section', { className: 'listing-photo-manager' }, [
        el('h3', { text: title + ' (' + photos.length + '/5)' }),
        el('p', { className: 'card-meta', text: description }),
        photoGrid,
        photos.length < 5
            ? uploadForm
            : el('p', { className: 'card-meta', text: 'This gallery has reached the 5-photo limit.' })
    ]);
}
function createListingRow(listing) {
    const isVacant = listing.status === 'vacant';
    const nextStatus = isVacant ? 'occupied' : 'vacant';

    return el('div', { className: 'listing-row' }, [
        el('div', { className: 'listing-row-info' }, [
            el('span', {
                className: `badge badge-${listing.status}`,
                text: isVacant ? 'Vacant' : 'Occupied'
            }),
            el('h3', { className: 'listing-row-title', text: listing.title }),
            el('p', { className: 'card-meta', text: `${listing.house_type} · ${formatMoney(listing.rent_amount)}` })
        ]),
        el('div', { className: 'card-actions' }, [
            el('button', {
                className: 'button button-secondary',
                text: isVacant ? 'Mark as occupied' : 'Mark as vacant',
                attrs: { type: 'button' },
                on: { click: () => runAction(() => setListingStatus(listing.id, nextStatus), `Marked as ${nextStatus}`) }
            }),
            el('button', {
                className: 'button button-secondary',
                text: 'Change rent',
                attrs: { type: 'button' },
                on: { click: () => changeRent(listing) }
            }),
            el('button', {
                className: 'button button-danger',
                text: 'Delete',
                attrs: { type: 'button' },
                on: { click: () => removeThisListing(listing) }
            })
        ])
    ]);
}

async function loadListings() {
    const [listings, photos] = await Promise.all([
        fetchPropertyListings(propertyId),
        fetchPropertyPhotos(propertyId)
    ]);

    clear(listingArea);

    const exteriorPhotos = photos.filter((photo) => photo.listing_type_id === null);
    listingArea.append(createSharedPhotoManager(
        propertyId,
        exteriorPhotos,
        'Property exterior photos',
        'Shared by every house type at this property.'
    ));

    if (listings.length === 0) {
        listingArea.append(el('p', { className: 'state-message', text: 'No listings in this property yet.' }));
        return;
    }

    const groups = new Map();

    for (const listing of listings) {
        const key = String(listing.listing_type_id);
        if (!groups.has(key)) {
            groups.set(key, {
                id: listing.listing_type_id,
                name: listing.house_type,
                listings: []
            });
        }
        groups.get(key).listings.push(listing);
    }

    for (const group of groups.values()) {
        const typePhotos = photos.filter((photo) => Number(photo.listing_type_id) === Number(group.id));
        listingArea.append(el('section', { className: 'listing-type-group' }, [
            el('h2', {
                className: 'section-title listing-type-heading',
                text: group.name + ' · ' + group.listings.length + ' unit' + (group.listings.length === 1 ? '' : 's')
            }),
            createSharedPhotoManager(
                propertyId,
                typePhotos,
                group.name + ' photos',
                'These photos are shared by every ' + group.name + ' unit in this property.',
                group.id
            ),
            ...group.listings.map(createListingRow)
        ]));
    }
}
async function removeThisProperty(property) {
    if (!await showConfirmDialog({ title: 'Delete this property?', message: `Delete “${property.name}” and all its listings? This cannot be undone.`, confirmText: 'Delete property', danger: true })) {
        return;
    }

    try {
        await deleteProperty(property.id);
        navigateWithTransition('landlord-dashboard.html');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function renderHeader(property) {
    clear(headerArea);

    headerArea.append(
        el('a', { className: 'back-link', text: '← Back to dashboard', attrs: { href: 'landlord-dashboard.html' } }),
        el('div', { className: 'page-title-row' }, [
            el('div', {}, [
                el('h1', { className: 'page-title', text: property.name }),
                el('p', { className: 'card-meta', text: property.area || 'Area not set' })
            ]),
            createVerificationChip(property)
        ]),
        property.is_verified
            ? null
            : el('p', { className: 'notice', text: 'Your listings are hidden from the public until an admin visits and verifies this property.' }),
        el('div', { className: 'card-actions' }, [
            el('a', { className: 'button', text: 'Add a listing', attrs: { href: `add-listing.html?property=${property.id}` } }),
            el('button', {
                className: 'button button-danger',
                text: 'Delete property',
                attrs: { type: 'button' },
                on: { click: () => removeThisProperty(property) }
            })
        ]),
        el('h2', { className: 'section-title', text: 'Listings' })
    );
}

async function init() {
    renderNavbar();

    if (!/^\d+$/.test(propertyId || '')) {
        root.append(el('p', { className: 'state-message', text: 'Open this page from one of your properties.' }));
        return;
    }

    const user = await requireRole(['landlord', 'admin'], 'This page is for landlords and caretakers.');

    if (!user) {
        return;
    }

    try {
        const data = await fetchLandlordDashboard();
        const property = data.properties.find((item) => String(item.id) === propertyId);

        if (!property) {
            root.append(el('p', { className: 'state-message', text: 'Property not found among your properties.' }));
            return;
        }

        root.append(headerArea, listingArea);
        renderHeader(property);
        await loadListings();
    } catch (error) {
        root.append(el('p', { className: 'state-message', text: error.message }));
    }
}

init();
