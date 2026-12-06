import { API_BASE_URL } from '../config.js';
import { getToken, clearSession } from '../utils/storage.js';

export class ApiError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

export async function apiRequest(path, options = {}) {
    const { method = 'GET', body, query } = options;

    let url = `${API_BASE_URL}${path}`;

    if (query) {
        const params = new URLSearchParams();

        for (const [key, value] of Object.entries(query)) {
            if (value !== undefined && value !== null && value !== '') {
                params.set(key, value);
            }
        }

        const queryString = params.toString();

        if (queryString) {
            url += `?${queryString}`;
        }
    }

    const headers = {};
    const token = getToken();
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    if (body !== undefined && !isFormData) {
        headers['Content-Type'] = 'application/json';
    }

    let response;

    try {
        response = await fetch(url, {
            method,
            headers,
            body: body !== undefined ? (isFormData ? body : JSON.stringify(body)) : undefined
        });
    } catch (error) {
        throw new ApiError(0, 'Could not reach the server. Check your connection.');
    }

    if (response.status === 204) {
        return null;
    }

    let data = null;

    try {
        data = await response.json();
    } catch (error) {
        data = null;
    }

    if (!response.ok) {
        if (response.status === 401 && token) {
            clearSession();
        }

        throw new ApiError(response.status, (data && data.error) || 'Something went wrong');
    }

    return data;
}