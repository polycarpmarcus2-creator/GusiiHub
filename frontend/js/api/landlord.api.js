import { apiRequest } from './client.js';

export function fetchLandlordDashboard() {
    return apiRequest('/landlord/dashboard');
}

export function createProperty(fields) {
    return apiRequest('/properties', { method: 'POST', body: fields });
}

export function deleteProperty(id) {
    return apiRequest(`/properties/${id}`, { method: 'DELETE' });
}

export function fetchPropertyPhotos(propertyId) {
    return apiRequest('/properties/' + propertyId + '/photos');
}

export function uploadPropertyPhoto(propertyId, file, listingTypeId = null) {
    const body = new FormData();
    body.append('image', file);

    if (listingTypeId !== null) {
        body.append('listing_type_id', String(listingTypeId));
    }

    return apiRequest('/properties/' + propertyId + '/photos', { method: 'POST', body });
}

export function fetchPropertyListings(propertyId) {
    return apiRequest(`/properties/${propertyId}/listings`);
}

export function createListing(propertyId, fields) {
    return apiRequest(`/properties/${propertyId}/listings`, { method: 'POST', body: fields });
}

export function uploadListingPhoto(listingId, file, photoType) {
    const body = new FormData();
    body.append('image', file);
    body.append('photo_type', photoType);
    return apiRequest('/listings/' + listingId + '/photos', { method: 'POST', body });
}

export function deleteListingPhoto(photoId) {
    return apiRequest('/photos/' + photoId, { method: 'DELETE' });
}

export function setListingStatus(id, status) {
    return apiRequest(`/listings/${id}/status`, { method: 'PATCH', body: { status } });
}

export function updateListing(id, fields) {
    return apiRequest(`/listings/${id}`, { method: 'PATCH', body: fields });
}

export function deleteListing(id) {
    return apiRequest(`/listings/${id}`, { method: 'DELETE' });
}