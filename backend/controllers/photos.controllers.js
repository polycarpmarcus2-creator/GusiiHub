import { createPhoto, countListingPhotos, countPropertyPhotos, getPropertyPhotos, deletePhoto } from '../models/photos.model.js';
import { getListingTypeById } from '../models/lookups.model.js';
import { isStorageConfigured, uploadImageBuffer, deleteImage } from '../services/cloudinary.services.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toPositiveInteger } from '../utils/parse.js';

const MAX_PHOTOS = 5;

export const listManagePropertyPhotos = asyncHandler(async (req, res) => {
    res.json(await getPropertyPhotos(req.property.id));
});

export const addListingPhoto = asyncHandler(async (req, res) => {
    if (!isStorageConfigured()) {
        return res.status(503).json({ error: 'Photo storage is not set up yet' });
    }

    if (!req.file) {
        return res.status(400).json({ error: 'Send an image in the "image" field' });
    }

    const count = await countListingPhotos(req.listing.id);

    if (count >= MAX_PHOTOS) {
        return res.status(409).json({ error: `A listing can have at most ${MAX_PHOTOS} photos` });
    }

    const photoType = req.body && req.body.photo_type === 'exterior' ? 'exterior' : 'interior';

    const uploaded = await uploadImageBuffer(req.file.buffer, 'gusiihub/listings');
    const photo = await createPhoto(req.listing.id, null, null, uploaded.url, photoType, uploaded.publicId);

    res.status(201).json({ photo });
});

export const addPropertyPhoto = asyncHandler(async (req, res) => {
    if (!isStorageConfigured()) {
        return res.status(503).json({ error: 'Photo storage is not set up yet' });
    }

    if (!req.file) {
        return res.status(400).json({ error: 'Send an image in the "image" field' });
    }

    let listingTypeId = null;
    let photoType = 'exterior';

    if (req.body && req.body.listing_type_id !== undefined) {
        listingTypeId = toPositiveInteger(req.body.listing_type_id);

        if (listingTypeId === null) {
            return res.status(400).json({ error: 'listing_type_id must be a positive whole number' });
        }

        if (!await getListingTypeById(listingTypeId)) {
            return res.status(404).json({ error: 'House type not found' });
        }

        photoType = 'interior';
    }

    const count = await countPropertyPhotos(req.property.id, listingTypeId);

    if (count >= MAX_PHOTOS) {
        const gallery = listingTypeId === null ? 'A property can have' : 'A house type can have';
        return res.status(409).json({ error: gallery + ' at most ' + MAX_PHOTOS + ' photos' });
    }

    const uploaded = await uploadImageBuffer(req.file.buffer, 'gusiihub/properties');
    const photo = await createPhoto(null, req.property.id, listingTypeId, uploaded.url, photoType, uploaded.publicId);

    res.status(201).json({ photo });
});

export const removePhoto = asyncHandler(async (req, res) => {
    const deleted = await deletePhoto(req.photo.id);

    try {
        await deleteImage(deleted.storage_id);
    } catch (error) {
        console.log('Could not delete the stored image:', error.message);
    }

    res.status(204).send();
});