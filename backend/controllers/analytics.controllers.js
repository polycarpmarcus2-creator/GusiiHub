import { getRentStats } from '../models/analytics.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toPositiveInteger, cleanText } from '../utils/parse.js';

export const rentAnalytics = asyncHandler(async (req, res) => {
    const { area, type_id } = req.query;

    let typeId;

    if (type_id !== undefined) {
        typeId = toPositiveInteger(type_id);

        if (typeId === null) {
            return res.status(400).json({ error: 'type_id must be a positive whole number' });
        }
    }

    const cleanArea = area === undefined ? undefined : cleanText(area) ?? undefined;

    res.json(await getRentStats(cleanArea, typeId));
});