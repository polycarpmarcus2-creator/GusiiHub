import { createMarketplaceItem, deleteMarketplaceItem, listMarketplaceItems, updateMarketplaceAvailability, updateMarketplaceStatus } from '../models/marketplace.model.js';
import { isStorageConfigured, uploadImageBuffer, deleteImage } from '../services/cloudinary.services.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cleanText, toNonNegativeNumber, toPositiveInteger } from '../utils/parse.js';

const CATEGORIES = ['electronics', 'furniture', 'clothing', 'books', 'appliances', 'beauty', 'other'];
const STATUSES = ['pending', 'approved', 'rejected'];

export const getMarketplaceItems = asyncHandler(async (req, res) => {
    const { category, search, page = '1', limit = '24' } = req.query;
    if (category && !CATEGORIES.includes(category)) return res.status(400).json({ error: 'Choose a valid item category.' });
    if (typeof search === 'string' && search.length > 100) return res.status(400).json({ error: 'Search must be 100 characters or fewer.' });
    const pageNumber = toPositiveInteger(page);
    const pageSize = toPositiveInteger(limit);
    if (!pageNumber || !pageSize) return res.status(400).json({ error: 'Page and limit must be positive whole numbers.' });
    const result = await listMarketplaceItems({ status: 'approved', category, search: cleanText(search), limit: Math.min(pageSize, 48), offset: (pageNumber - 1) * Math.min(pageSize, 48) });
    res.json(result);
});

export const getMyMarketplaceItems = asyncHandler(async (req, res) => {
    res.json(await listMarketplaceItems({ status: null, sellerId: req.user.id, limit: 100, includePrivate: true }));
});

export const changeMyMarketplaceAvailability = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);
    const { availability_status: availabilityStatus } = req.body || {};
    if (!id) return res.status(400).json({ error: 'Item id must be a positive whole number.' });
    if (!['available', 'sold'].includes(availabilityStatus)) return res.status(400).json({ error: 'Status must be available or sold.' });
    const item = await updateMarketplaceAvailability(id, req.user.id, availabilityStatus);
    if (!item) return res.status(404).json({ error: 'Marketplace item not found.' });
    res.json({ item });
});

async function removeItem(id, sellerId, res) {
    const storageIds = await deleteMarketplaceItem(id, sellerId);
    if (!storageIds) return res.status(404).json({ error: 'Marketplace item not found.' });
    await Promise.allSettled(storageIds.map(storageId => deleteImage(storageId)));
    return res.status(204).send();
}

export const removeMyMarketplaceItem = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);
    if (!id) return res.status(400).json({ error: 'Item id must be a positive whole number.' });
    await removeItem(id, req.user.id, res);
});

export const removeAdminMarketplaceItem = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);
    if (!id) return res.status(400).json({ error: 'Item id must be a positive whole number.' });
    await removeItem(id, null, res);
});

export const submitMarketplaceItem = asyncHandler(async (req, res) => {
    if (!isStorageConfigured()) return res.status(503).json({ error: 'Photo storage is not set up yet.' });
    const body = req.body || {};
    const itemName = cleanText(body.item_name);
    const category = body.category;
    const description = cleanText(body.description);
    const price = toNonNegativeNumber(body.price);
    const location = cleanText(body.location);
    const sellerName = cleanText(body.seller_name);
    const contactPhone = cleanText(body.contact_phone);
    if (!itemName || itemName.length > 140) return res.status(400).json({ error: 'Enter an item name (up to 140 characters).' });
    if (!CATEGORIES.includes(category)) return res.status(400).json({ error: 'Choose an item category.' });
    if (!description || description.length < 10 || description.length > 2000) return res.status(400).json({ error: 'Description must be between 10 and 2,000 characters.' });
    if (price === null) return res.status(400).json({ error: 'Enter a valid price of zero or more.' });
    if (!location || location.length > 160) return res.status(400).json({ error: 'Enter a location (up to 160 characters).' });
    if (!sellerName || sellerName.length > 120) return res.status(400).json({ error: 'Enter your name (up to 120 characters).' });
    if (!contactPhone || contactPhone.length > 40) return res.status(400).json({ error: 'Enter a contact phone number.' });
    if (!req.files?.length || req.files.length > 2) return res.status(400).json({ error: 'Upload one or two photos of the item.' });
    const uploaded = [];
    try {
        for (const file of req.files) uploaded.push(await uploadImageBuffer(file.buffer, 'gusiihub/marketplace'));
        const item = await createMarketplaceItem({ sellerId: req.user.id, itemName, category, description, price, location, sellerName, contactPhone }, uploaded);
        res.status(201).json({ item, message: 'Your item was submitted for admin review.' });
    } catch (error) {
        await Promise.allSettled(uploaded.map(photo => deleteImage(photo.publicId)));
        throw error;
    }
});

export const getAdminMarketplaceItems = asyncHandler(async (req, res) => {
    const status = req.query.status || 'pending';
    if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Choose a valid item status.' });
    res.json(await listMarketplaceItems({ status, limit: 100, includePrivate: true }));
});

export const moderateMarketplaceItem = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);
    const { status, admin_note = '' } = req.body || {};
    if (!id) return res.status(400).json({ error: 'Item id must be a positive whole number.' });
    if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ error: 'Choose approve or reject.' });
    if (typeof admin_note !== 'string' || admin_note.length > 1000) return res.status(400).json({ error: 'Admin note must be 1,000 characters or fewer.' });
    const item = await updateMarketplaceStatus(id, status, admin_note.trim());
    if (!item) return res.status(404).json({ error: 'Marketplace item not found.' });
    res.json({ item });
});
