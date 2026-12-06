import jwt from 'jsonwebtoken';
import { fetch, Agent } from 'undici';

const slowNetworkAgent = new Agent({ connect: { timeout: 30000 } });

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const PROFILE_URL = 'https://openidconnect.googleapis.com/v1/userinfo';

function stateSecret() {
    return `${process.env.JWT_SECRET}:google-state`;
}

export function isGoogleConfigured() {
    return Boolean(
        process.env.GOOGLE_CLIENT_ID &&
        process.env.GOOGLE_CLIENT_SECRET &&
        process.env.GOOGLE_REDIRECT_URI
    );
}

export function createState(role) {
    return jwt.sign({ purpose: 'google_login', role }, stateSecret(), { expiresIn: '10m' });
}

export function readState(state) {
    try {
        const decoded = jwt.verify(state, stateSecret());
        return decoded.purpose === 'google_login' ? decoded : null;
    } catch (error) {
        return null;
    }
}

export function buildGoogleLoginUrl(state) {
    const params = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID,
        redirect_uri: process.env.GOOGLE_REDIRECT_URI,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        prompt: 'select_account'
    });

    return `${AUTH_URL}?${params.toString()}`;
}





async function fetchWithRetry(url, options, attempts = 3) {
    let lastError;

    for (let attempt = 1; attempt <= attempts; attempt++) {
        try {
            return await fetch(url, options);
        } catch (error) {
            lastError = error;
            console.log(`Google request failed (attempt ${attempt} of ${attempts}):`, error.cause?.code || error.message);
        }
    }

    throw lastError;
}




export async function getGoogleProfile(code) {
    const tokenResponse = await fetchWithRetry(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            code,
            client_id: process.env.GOOGLE_CLIENT_ID,
            client_secret: process.env.GOOGLE_CLIENT_SECRET,
            redirect_uri: process.env.GOOGLE_REDIRECT_URI,
            grant_type: 'authorization_code'
        })
    });

    if (!tokenResponse.ok) {
        throw new Error('Google refused the sign-in code');
    }

    const tokens = await tokenResponse.json();

    const profileResponse = await fetch(PROFILE_URL, {
        headers: { Authorization: `Bearer ${tokens.access_token}` }
    });

    if (!profileResponse.ok) {
        throw new Error('Could not read the Google profile');
    }

    return profileResponse.json();
}