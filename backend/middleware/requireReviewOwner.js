import { findReviewById } from '../models/reviews.model.js';
import { toPositiveInteger } from '../utils/parse.js';

export async function requireReviewOwner(req, res, next) {
    try {
        const reviewId = toPositiveInteger(req.params.id);

        if (reviewId === null) {
            return res.status(400).json({ error: 'Review id must be a positive number' });
        }

        const review = await findReviewById(reviewId);

        if (!review) {
            return res.status(404).json({ error: 'Review not found' });
        }

        const isAuthor = review.user_id === req.user.id;
        const adminMayDelete = req.user.role === 'admin' && req.method === 'DELETE';

        if (!isAuthor && !adminMayDelete) {
            return res.status(403).json({ error: 'You can only change your own review' });
        }

        req.review = review;
        next();
    } catch (error) {
        console.log('Error checking review ownership:', error.message);
        res.status(500).json({ error: 'Could not verify review ownership' });
    }
}