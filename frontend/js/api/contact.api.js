import { apiRequest } from './client.js';

export function submitContactMessage(body) {
    return apiRequest('/contact', { method: 'POST', body });
}
