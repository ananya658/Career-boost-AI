const ALLOWED_LOCAL_ORIGINS = new Set([
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173',
  'https://career-boost-ai-nine.vercel.app',
]);

export function resolveAllowedOrigin(req) {
  const origin = req?.headers?.origin;
  if (!origin || typeof origin !== 'string') return '';

  if (ALLOWED_LOCAL_ORIGINS.has(origin)) {
    return origin;
  }

  const appUrl = process.env.APP_URL;
  if (appUrl && origin === appUrl.replace(/\/$/, '')) {
    return origin;
  }

  const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';
  if (vercelUrl && origin === vercelUrl) {
    return origin;
  }

  return '';
}

export function applyCors(res, req) {
  const allowedOrigin = resolveAllowedOrigin(req);
  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Mail-API-Key');
}

export async function readJsonBody(req) {
  if (!req.body) return {};

  try {
    if (typeof req.body === 'string') {
      return req.body.trim() ? JSON.parse(req.body) : {};
    }

    if (Buffer.isBuffer(req.body)) {
      const text = req.body.toString('utf8').trim();
      return text ? JSON.parse(text) : {};
    }
  } catch {
    throw new Error('Invalid JSON payload');
  }

  return req.body;
}
