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
