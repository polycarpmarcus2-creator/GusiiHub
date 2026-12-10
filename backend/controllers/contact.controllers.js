import { createContactMessage, getContactMessages, updateContactMessage } from '../models/contact.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cleanText, toPositiveInteger } from '../utils/parse.js';

const TOPICS = ['general', 'listing', 'landlord', 'technical', 'other'];
const STATUSES = ['new', 'in_progress', 'resolved'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const submitContactMessage = asyncHandler(async (req, res) => {
    const body = req.body || {};
    // Honeypot: silently accept automated submissions without storing them.
    if (typeof body.company_website === 'string' && body.company_website.trim()) {
        return res.status(202).json({ message: 'Thanks. Your message has been received.' });
    }
    const name = cleanText(body.name);
    const email = cleanText(body.email)?.toLowerCase();
    const phone = cleanText(body.phone);
    const topic = body.topic;
    const message = cleanText(body.message);
    if (!name || name.length > 120) return res.status(400).json({ error: 'Enter your name (up to 120 characters).' });
    if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (phone && phone.length > 40) return res.status(400).json({ error: 'Phone number must be 40 characters or fewer.' });
    if (!TOPICS.includes(topic)) return res.status(400).json({ error: 'Choose a message topic.' });
    if (!message || message.length < 10 || message.length > 3000) return res.status(400).json({ error: 'Message must be between 10 and 3,000 characters.' });
    await createContactMessage({ name, email, phone, topic, message });
    res.status(201).json({ message: 'Thanks for contacting GusiiHub. Your message is in our support inbox.' });
});

export const listContactMessages = asyncHandler(async (req, res) => {
    const { status } = req.query;
    if (status !== undefined && !STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid contact message status.' });
    const parsedLimit = req.query.limit === undefined ? 50 : toPositiveInteger(req.query.limit);
    if (!parsedLimit) return res.status(400).json({ error: 'limit must be a positive whole number.' });
    res.json(await getContactMessages(status, Math.min(parsedLimit, 100)));
});

export const changeContactMessage = asyncHandler(async (req, res) => {
    const id = toPositiveInteger(req.params.id);
    const { status, admin_note } = req.body || {};
    if (!id) return res.status(400).json({ error: 'Message id must be a positive whole number.' });
    if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Choose a valid message status.' });
    if (admin_note !== undefined && (typeof admin_note !== 'string' || admin_note.length > 1000)) {
        return res.status(400).json({ error: 'Admin note must be 1,000 characters or fewer.' });
    }
    const updated = await updateContactMessage(id, status, admin_note === undefined ? '' : admin_note.trim());
    if (!updated) return res.status(404).json({ error: 'Contact message not found.' });
    res.json({ message: updated });
});
