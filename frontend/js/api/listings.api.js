import { apiRequest } from './client.js';

export function fetchListings(query) {
    return apiRequest('/listings', { query });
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

export function fetchAmenities() {
    return apiRequest('/amenities');
}