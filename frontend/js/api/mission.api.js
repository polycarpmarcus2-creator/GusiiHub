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

export function fetchMissionSources() {
    return apiRequest('/mission/admin/sources');
}

export function addMissionSource(body) {
    return apiRequest('/mission/admin/sources', { method: 'POST', body });
}

export function reviewMissionSource(id, body) {
    return apiRequest(`/mission/admin/sources/${id}`, { method: 'PATCH', body });
}

export function addMissionLead(body) {
    return apiRequest('/mission/admin/leads', { method: 'POST', body });
}

export function analyzeMissionFrames(frames) {
    const body = new FormData();
    body.append('permission_confirmed', 'true');
    frames.forEach(frame => body.append('frames', frame, frame.name));
    return apiRequest('/mission/admin/analyze-frames', { method: 'POST', body });
}

export function addMissionVideoLead(lead, frames) {
    const body = new FormData();
    body.append('permission_confirmed', 'true');
    for (const [key, value] of Object.entries(lead)) body.append(key, String(value ?? ''));
    frames.forEach(frame => body.append('frames', frame, frame.name));
    return apiRequest('/mission/admin/video-leads', { method: 'POST', body });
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
