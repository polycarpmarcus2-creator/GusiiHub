import { getPropertyById, getPublicPropertyById } from '../models/properties.model.js';
import {
    getReviewsByProperty, getPropertyRating, createReview, updateReview, deleteReview
} from '../models/reviews.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toPositiveInteger, getPaging, cleanText, isTextOrNull } from '../utils/parse.js';

export const listPropertyReviews = asyncHandler(async (req, res) => {
    const propertyId = toPositiveInteger(req.params.id);

    if (propertyId === null) {
        return res.status(400).json({ error: 'Property id must be a positive number' });
    }

    const paging = getPaging(req.query);

    if (!paging) {
        return res.status(400).json({ error: 'page and limit must be positive whole numbers' });
    }

    const property = await getPublicPropertyById(propertyId);

    if (!property) {
        return res.status(404).json({ error: 'Property not found' });
    }

    const offset = (paging.page - 1) * paging.limit;
    const { data, total } = await getReviewsByProperty(propertyId, paging.limit, offset);
    const rating = await getPropertyRating(propertyId);

    res.json({ data, page: paging.page, limit: paging.limit, total, avg_rating: rating.avg_rating });
});

export const addReview = asyncHandler(async (req, res) => {
    const propertyId = toPositiveInteger(req.params.id);

    if (propertyId === null) {
        return res.status(400).json({ error: 'Property id must be a positive number' });
    }

    const { rating, comment } = req.body || {};
    const ratingNumber = toPositiveInteger(rating);

    if (ratingNumber === null || ratingNumber > 5) {
        return res.status(400).json({ error: 'rating must be a whole number from 1 to 5' });
    }

    if (comment !== undefined && !isTextOrNull(comment)) {
        return res.status(400).json({ error: 'comment must be text' });
    }

    const property = await getPropertyById(propertyId);

    if (!property || !property.is_verified) {
        return res.status(404).json({ error: 'Property not found' });
    }

    if (property.owner_id === req.user.id) {
        return res.status(403).json({ error: 'You cannot review your own property' });
    }

    let review;

    try {
        review = await createReview(req.user.id, propertyId, ratingNumber, cleanText(comment));
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({ error: 'You have already reviewed this property' });
        }
        throw error;
    }

    res.status(201).json({ review });
});

export const editReview = asyncHandler(async (req, res) => {
    const { rating, comment } = req.body || {};
    const changes = {};

    if (rating !== undefined) {
        const ratingNumber = toPositiveInteger(rating);

        if (ratingNumber === null || ratingNumber > 5) {
            return res.status(400).json({ error: 'rating must be a whole number from 1 to 5' });
        }
        changes.rating = ratingNumber;
    }

    if (comment !== undefined) {
        if (!isTextOrNull(comment)) {
            return res.status(400).json({ error: 'comment must be text' });
        }
        changes.comment = cleanText(comment);
    }

    if (Object.keys(changes).length === 0) {
        return res.status(400).json({ error: 'Send at least one field to change' });
    }

    const review = await updateReview(req.review.id, changes);

    res.json({ review });
});

export const removeReview = asyncHandler(async (req, res) => {
    await deleteReview(req.review.id);
    res.status(204).send();
});