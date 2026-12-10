import { apiRequest } from './client.js';

export function fetchPendingProperties() {
    return apiRequest('/admin/properties/pending');
}

export function recordVisit(propertyId, body) {
    return apiRequest(`/admin/properties/${propertyId}/visits`, { method: 'POST', body });
}

export function decideVerification(propertyId, decision, reason) {
    return apiRequest(`/admin/properties/${propertyId}/verify`, {
        method: 'PATCH',
        body: { decision, reason }
    });
}

export function fetchReports(query) {
    return apiRequest('/admin/reports', { query });
}

export function resolveReport(id, status, note) {
    return apiRequest(`/admin/reports/${id}`, { method: 'PATCH', body: { status, note } });
}

export function fetchUsers(query) {
    return apiRequest('/admin/users', { query });
}

export function changeUserRole(id, role) {
    return apiRequest(`/admin/users/${id}/role`, { method: 'PATCH', body: { role } });
}

export function fetchFreeSlots() {
    return apiRequest('/registration/free-slots');
}

export function recordRegistrationPayment(body) {
    return apiRequest('/admin/registration-payments', { method: 'POST', body });
}

export function fetchAllAds() {
    return apiRequest('/admin/ads');
}

export function createAd(body) {
    return apiRequest('/admin/ads', { method: 'POST', body });
}

export function updateAd(id, body) {
    return apiRequest(`/admin/ads/${id}`, { method: 'PATCH', body });
}

export function deleteAd(id) {
    return apiRequest(`/admin/ads/${id}`, { method: 'DELETE' });
}
export function fetchContactMessages(query) {
    return apiRequest('/admin/contact-messages', { query });
}

export function updateContactMessage(id, body) {
    return apiRequest(`/admin/contact-messages/${id}`, { method: 'PATCH', body });
}

export function fetchMarketplaceReviewItems(query) {
    return apiRequest('/admin/marketplace-items', { query });
}

export function reviewMarketplaceItem(id, body) {
    return apiRequest(`/admin/marketplace-items/${id}`, { method: 'PATCH', body });
}

export function deleteMarketplaceItem(id) {
    return apiRequest(`/admin/marketplace-items/${id}`, { method: 'DELETE' });
}
