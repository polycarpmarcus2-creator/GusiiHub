import { updateUser } from '../models/users.model.js';
import { getPreferences, savePreferences } from '../models/preferences.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toPositiveInteger, toNonNegativeNumber, cleanText, isTextOrNull } from '../utils/parse.js';

function readOptional(value, converter) {
    if (value === undefined || value === null) {
        return { value: null };
    }

    const converted = converter(value);

    return converted === null ? { error: true } : { value: converted };
}

export const updateMe = asyncHandler(async (req, res) => {
    const { full_name, phone } = req.body || {};
    const changes = {};

    if (full_name !== undefined) {
        if (typeof full_name !== 'string' || full_name.trim() === '') {
            return res.status(400).json({ error: 'full_name must be text and not empty' });
        }
        changes.fullName = full_name.trim();
    }

    if (phone !== undefined) {
        if (!isTextOrNull(phone)) {
            return res.status(400).json({ error: 'phone must be text' });
        }
        changes.phone = cleanText(phone);
    }

    if (Object.keys(changes).length === 0) {
        return res.status(400).json({ error: 'Send at least one field to change' });
    }

    const user = await updateUser(req.user.id, changes);

    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
});

export const getMyPreferences = asyncHandler(async (req, res) => {
    const preferences = await getPreferences(req.user.id);

    res.json({
        preferences: preferences || {
            max_rent: null,
            preferred_type_id: null,
            reference_point_id: null,
            max_distance_km: null
        }
    });
});

export const saveMyPreferences = asyncHandler(async (req, res) => {
    const body = req.body || {};

    const maxRent = readOptional(body.max_rent, toNonNegativeNumber);
    const typeId = readOptional(body.preferred_type_id, toPositiveInteger);
    const refPointId = readOptional(body.reference_point_id, toPositiveInteger);
    const maxDistance = readOptional(body.max_distance_km, toNonNegativeNumber);

    if (maxRent.error || typeId.error || refPointId.error || maxDistance.error) {
        return res.status(400).json({ error: 'Check the values: money and distance must be 0 or more, ids must be positive whole numbers' });
    }

    let preferences;

    try {
        preferences = await savePreferences(req.user.id, maxRent.value, typeId.value, refPointId.value, maxDistance.value);
    } catch (error) {
        if (error.code === '23503') {
            return res.status(400).json({ error: 'That house type or reference point does not exist' });
        }
        throw error;
    }

    res.json({ preferences });
});