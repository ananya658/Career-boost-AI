import crypto from 'node:crypto';

const isProd = Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');
const tokenSecret = process.env.EMAIL_TOKEN_SECRET || (isProd ? '' : 'dev-email-token-secret');

function ensureTokenSecret() {
    if (!tokenSecret) {
        throw new Error('EMAIL_TOKEN_SECRET must be configured in production.');
    }
    return tokenSecret;
}

function base64UrlEncode(input) {
    return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
    return Buffer.from(input, 'base64url').toString('utf8');
}

function sign(payload) {
    return crypto.createHmac('sha256', ensureTokenSecret()).update(payload).digest('base64url');
}

export function createOtpCode() {
    return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

export function hashOtp(email, code) {
    return crypto.createHmac('sha256', ensureTokenSecret()).update(`${email.toLowerCase()}:${code}`).digest('hex');
}

export function createSignedToken(payload, ttlMinutes) {
    const expiresAt = Date.now() + ttlMinutes * 60 * 1000;
    const encodedPayload = base64UrlEncode(JSON.stringify({...payload, expiresAt }));
    const signature = sign(encodedPayload);
    return `${encodedPayload}.${signature}`;
}

export function verifySignedToken(token) {
    if (typeof token !== 'string' || !token.includes('.')) {
        throw new Error('Invalid token');
    }

    const [encodedPayload, signature] = token.split('.');

    if (!encodedPayload || !signature) {
        throw new Error('Invalid token');
    }

    const expectedSignature = sign(encodedPayload);
    const actual = Buffer.from(signature);
    const expected = Buffer.from(expectedSignature);

    if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
        throw new Error('Invalid token');
    }

    const payload = JSON.parse(base64UrlDecode(encodedPayload));

    if (!payload.expiresAt || Date.now() > payload.expiresAt) {
        throw new Error('Token expired');
    }

    return payload;
}