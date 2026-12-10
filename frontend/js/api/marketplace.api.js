import { apiRequest } from './client.js';

export function fetchMarketplaceItems(query) {
    return apiRequest('/marketplace', { query });
}

export function submitMarketplaceItem(body) {
    return apiRequest('/marketplace', { method: 'POST', body });
}

export function fetchMyMarketplaceItems() {
    return apiRequest('/marketplace/mine');
}

export function setMyMarketplaceAvailability(id, availability_status) {
    return apiRequest(`/marketplace/${id}/availability`, { method: 'PATCH', body: { availability_status } });
}

export function deleteMyMarketplaceItem(id) {
    return apiRequest(`/marketplace/${id}`, { method: 'DELETE' });
}
