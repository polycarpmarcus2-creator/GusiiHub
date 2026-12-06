import { apiRequest } from './client.js';

export function fetchMissionListings() {
    return apiRequest('/mission/listings');
}

export function sendMissionInquiry(id, body) {
    return apiRequest(`/mission/listings/${id}/inquiries`, { method: 'POST', body });
}

export function fetchMissionLeads() {
    return apiRequest('/mission/admin/leads');
}

export function addMissionLead(body) {
    return apiRequest('/mission/admin/leads', { method: 'POST', body });
}

export function reviewMissionLead(id, body) {
    return apiRequest(`/mission/admin/leads/${id}`, { method: 'PATCH', body });
}

export function fetchMissionInquiries() {
    return apiRequest('/mission/admin/inquiries');
}

export function updateMissionInquiry(id, status) {
    return apiRequest(`/mission/admin/inquiries/${id}`, { method: 'PATCH', body: { status } });
}
