import { createPhoto, countListingPhotos, countPropertyPhotos, deletePhoto } from '../models/photos.model.js';
import { isStorageConfigured, uploadImageBuffer, deleteImage } from '../services/cloudinary.services.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const MAX_PHOTOS = 5;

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
    const photo = await createPhoto(req.listing.id, null, uploaded.url, photoType, uploaded.publicId);

    res.status(201).json({ photo });
});

export const addPropertyPhoto = asyncHandler(async (req, res) => {
    if (!isStorageConfigured()) {
        return res.status(503).json({ error: 'Photo storage is not set up yet' });
    }

    if (!req.file) {
        return res.status(400).json({ error: 'Send an image in the "image" field' });
    }

    const count = await countPropertyPhotos(req.property.id);

    if (count >= MAX_PHOTOS) {
        return res.status(409).json({ error: `A property can have at most ${MAX_PHOTOS} photos` });
    }

    const uploaded = await uploadImageBuffer(req.file.buffer, 'gusiihub/properties');
    const photo = await createPhoto(null, req.property.id, uploaded.url, 'exterior', uploaded.publicId);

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