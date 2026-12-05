import { getNotifications, markNotificationRead as setNotificationRead } from '../models/notifications.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toPositiveInteger, getPaging } from '../utils/parse.js';

export const listNotifications = asyncHandler(async (req, res) => {
    const paging = getPaging(req.query);

    if (!paging) {
        return res.status(400).json({ error: 'page and limit must be positive whole numbers' });
    }

    const unreadOnly = req.query.unread_only === 'true';
    const offset = (paging.page - 1) * paging.limit;

    const { data, total } = await getNotifications(req.user.id, unreadOnly, paging.limit, offset);

    res.json({ data, page: paging.page, limit: paging.limit, total });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);

    if (id === null) {
        return res.status(400).json({ error: 'Notification id must be a positive number' });
    }

    const notification = await setNotificationRead(id, req.user.id);

    if (!notification) {
        return res.status(404).json({ error: 'Notification not found' });
    }

    res.json({ notification });
});