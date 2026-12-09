import { apiRequest } from './client.js';

export function fetchListings(query) {
    return apiRequest('/listings', { query });
}

export function interpretListingSearch(prompt) {
    return apiRequest('/listings/ai-search', { method: 'POST', body: { prompt } });
}

export function fetchListing(id) {
    return apiRequest(`/listings/${id}`);
}

export function fetchListingContact(id) {
    return apiRequest(`/listings/${id}/contact`);
}

export function fetchListingTypes() {
    return apiRequest('/listing-types');
}

export function saveListing(id) {
    return apiRequest(`/saved/${id}`, { method: 'POST' });
}

export function fetchSavedListings(query) {
    return apiRequest('/saved', { query });
}

export function unsaveListing(id) {
    return apiRequest(`/saved/${id}`, { method: 'DELETE' });
}

export function fetchAmenities() {
    return apiRequest('/amenities');
}
