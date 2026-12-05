import { findPhotoWithOwner } from '../models/photos.model.js';
import { toPositiveInteger } from '../utils/parse.js';

export async function requirePhotoOwner(req, res, next) {
    try {
        const photoId = toPositiveInteger(req.params.id);

        if (photoId === null) {
            return res.status(400).json({ error: 'Photo id must be a positive number' });
        }

        const photo = await findPhotoWithOwner(photoId);

        if (!photo) {
            return res.status(404).json({ error: 'Photo not found' });
        }

        if (req.user.role !== 'admin' && photo.owner_id !== req.user.id) {
            return res.status(403).json({ error: 'You do not own this photo' });
        }

        req.photo = photo;
        next();
    } catch (error) {
        console.log('Error checking photo ownership:', error.message);
        res.status(500).json({ error: 'Could not verify photo ownership' });
    }
}