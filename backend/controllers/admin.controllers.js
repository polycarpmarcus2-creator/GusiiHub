import { getPropertyById, getPendingProperties, setPropertyVerified } from '../models/properties.model.js';
import { createVisit, getLatestVisit } from '../models/visits.model.js';
import { getReports, updateReport } from '../models/reports.model.js';
import { listUsers as findUsers, updateUserRole } from '../models/users.model.js';
import {
    FREE_SLOT_LIMIT, countFreeRegistrations, findRegistration, createRegistration
} from '../models/registrations.model.js';
import { createNotification } from '../models/notifications.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toPositiveInteger, toNonNegativeNumber, getPaging, cleanText, isTextOrNull } from '../utils/parse.js';

const ROLES = ['tenant', 'landlord', 'caretaker', 'admin'];

export const listPendingProperties = asyncHandler(async (req, res) => {
    res.json(await getPendingProperties());
});

export const recordVisit = asyncHandler(async (req, res) => {
    const propertyId = toPositiveInteger(req.params.id);

    if (propertyId === null) {
        return res.status(400).json({ error: 'Property id must be a positive number' });
    }

    const { gps_matches, result, notes } = req.body || {};

    if (typeof gps_matches !== 'boolean') {
        return res.status(400).json({ error: 'gps_matches must be true or false' });
    }

    if (result !== 'confirmed' && result !== 'rejected') {
        return res.status(400).json({ error: 'result must be confirmed or rejected' });
    }

    if (notes !== undefined && !isTextOrNull(notes)) {
        return res.status(400).json({ error: 'notes must be text' });
    }

    const property = await getPropertyById(propertyId);

    if (!property) {
        return res.status(404).json({ error: 'Property not found' });
    }

    const visit = await createVisit(propertyId, req.user.id, gps_matches, result, cleanText(notes));

    res.status(201).json({ visit });
});

export const decideVerification = asyncHandler(async (req, res) => {
    const propertyId = toPositiveInteger(req.params.id);

    if (propertyId === null) {
        return res.status(400).json({ error: 'Property id must be a positive number' });
    }

    const { decision, reason } = req.body || {};

    if (decision !== 'approve' && decision !== 'reject') {
        return res.status(400).json({ error: 'decision must be approve or reject' });
    }

    const property = await getPropertyById(propertyId);

    if (!property) {
        return res.status(404).json({ error: 'Property not found' });
    }

    if (decision === 'approve') {
        const lastVisit = await getLatestVisit(propertyId);

        if (!lastVisit || lastVisit.result !== 'confirmed' || !lastVisit.gps_matches) {
            return res.status(409).json({
                error: 'Record a confirmed visit with a matching GPS position before approving'
            });
        }
    }

    const updated = await setPropertyVerified(propertyId, decision === 'approve');

    try {
        if (decision === 'approve') {
            await createNotification(updated.owner_id, 'Property verified', `${updated.name} is now live on GusiiHub.`);
        } else {
            const extra = cleanText(reason) ? ` Reason: ${cleanText(reason)}` : '';
            await createNotification(updated.owner_id, 'Property not approved', `${updated.name} was not approved.${extra}`);
        }
    } catch (error) {
        console.log('Could not send the notification:', error.message);
    }

    res.json({ property: updated });
});

export const listReports = asyncHandler(async (req, res) => {
    const { status } = req.query;

    if (status !== undefined && !['open', 'resolved', 'dismissed'].includes(status)) {
        return res.status(400).json({ error: 'status must be open, resolved or dismissed' });
    }

    const paging = getPaging(req.query);

    if (!paging) {
        return res.status(400).json({ error: 'page and limit must be positive whole numbers' });
    }

    const offset = (paging.page - 1) * paging.limit;
    const { data, total } = await getReports(status, paging.limit, offset);

    res.json({ data, page: paging.page, limit: paging.limit, total });
});

export const resolveReport = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);

    if (id === null) {
        return res.status(400).json({ error: 'Report id must be a positive number' });
    }

    const { status, note } = req.body || {};

    if (status !== 'resolved' && status !== 'dismissed') {
        return res.status(400).json({ error: 'status must be resolved or dismissed' });
    }

    if (note !== undefined && !isTextOrNull(note)) {
        return res.status(400).json({ error: 'note must be text' });
    }

    const report = await updateReport(id, status, cleanText(note));

    if (!report) {
        return res.status(404).json({ error: 'Report not found' });
    }

    res.json({ report });
});

export const listUsers = asyncHandler(async (req, res) => {
    const { role, search } = req.query;
    const filters = {};

    if (role !== undefined) {
        if (!ROLES.includes(role)) {
            return res.status(400).json({ error: `role must be one of: ${ROLES.join(', ')}` });
        }
        filters.role = role;
    }

    const cleanSearch = cleanText(search);

    if (cleanSearch !== null) {
        filters.search = cleanSearch;
    }

    const paging = getPaging(req.query);

    if (!paging) {
        return res.status(400).json({ error: 'page and limit must be positive whole numbers' });
    }

    filters.page = paging.page;
    filters.limit = paging.limit;

    const { data, total } = await findUsers(filters);

    res.json({ data, page: paging.page, limit: paging.limit, total });
});

export const changeUserRole = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);

    if (id === null) {
        return res.status(400).json({ error: 'User id must be a positive number' });
    }

    const { role } = req.body || {};

    if (!ROLES.includes(role)) {
        return res.status(400).json({ error: `role must be one of: ${ROLES.join(', ')}` });
    }

    if (id === req.user.id) {
        return res.status(403).json({ error: 'You cannot change your own role' });
    }

    const user = await updateUserRole(id, role);

    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
});

export const recordRegistrationPayment = asyncHandler(async (req, res) => {
    const { property_id, amount, method } = req.body || {};

    const propertyId = toPositiveInteger(property_id);

    if (propertyId === null) {
        return res.status(400).json({ error: 'property_id must be a positive whole number' });
    }

    const property = await getPropertyById(propertyId);

    if (!property) {
        return res.status(404).json({ error: 'Property not found' });
    }

    if (await findRegistration(propertyId)) {
        return res.status(409).json({ error: 'This property is already registered' });
    }

    const used = await countFreeRegistrations();
    const isFree = used < FREE_SLOT_LIMIT;

    let paidAmount = 0;
    let payMethod = null;

    if (!isFree) {
        paidAmount = toNonNegativeNumber(amount);

        if (paidAmount === null || paidAmount === 0) {
            return res.status(400).json({ error: 'The free slots are used up, so amount must be more than 0' });
        }

        if (method !== 'cash' && method !== 'mpesa') {
            return res.status(400).json({ error: 'method must be cash or mpesa' });
        }

        payMethod = method;
    }

    const registration = await createRegistration(propertyId, paidAmount, payMethod, isFree, req.user.id);

    res.status(201).json({
        registration,
        free_slots_remaining: Math.max(0, FREE_SLOT_LIMIT - used - (isFree ? 1 : 0))
    });
});