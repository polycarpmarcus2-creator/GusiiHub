import { apiRequest } from './client.js';

export function loginRequest(email, password) {
    return apiRequest('/auth/login', { method: 'POST', body: { email, password } });
}

export function registerRequest(fields) {
    return apiRequest('/auth/register', { method: 'POST', body: fields });
}

export function fetchMe() {
    return apiRequest('/auth/me');
}