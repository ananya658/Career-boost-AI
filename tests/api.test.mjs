import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import handler from '../api/functions.js';

function createMockReq({ method = 'GET', url = '/api/health', headers = {}, body = null } = {}) {
  const raw = body ? (typeof body === 'string' ? body : JSON.stringify(body)) : '';
  const stream = Readable.from(raw ? [Buffer.from(raw)] : []);
  stream.method = method;
  stream.url = url;
  stream.headers = {
    'content-type': 'application/json',
    ...headers,
  };
  stream.socket = { remoteAddress: '127.0.0.99' };
  return stream;
}

function createMockRes() {
  const resHeaders = {};
  return {
    statusCode: 200,
    headersSent: false,
    body: '',
    setHeader(name, value) {
      resHeaders[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return resHeaders[name.toLowerCase()];
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.headersSent = true;
      this.body = JSON.stringify(payload);
      return this;
    },
    end(payload = '') {
      this.headersSent = true;
      this.body = payload;
      return this;
    },
  };
}

describe('Backend API Security & Route Integrity', () => {
  it('returns 200 ok on /api/health without exposing secrets', async () => {
    const req = createMockReq({ method: 'GET', url: '/api/health' });
    const res = createMockRes();
    await handler(req, res);

    assert.equal(res.statusCode, 200);
    const data = JSON.parse(res.body);
    assert.equal(data.status, 'ok');
    assert.equal(typeof data.aiConfigured, 'boolean');
    assert.equal(typeof data.smtpConfigured, 'boolean');
  });

  it('rejects unauthenticated requests to protected routes with 401', async () => {
    const req = createMockReq({ method: 'GET', url: '/api/resumes' });
    const res = createMockRes();
    await handler(req, res);

    assert.equal(res.statusCode, 401);
  });

  it('rejects unsigned/forged JWT payloads instead of trusting sub claim', async () => {
    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({ sub: 'victim-user-uuid', email: 'victim@example.com' })).toString('base64url');
    const forgedJwt = `${header}.${payload}.forgedsig`;

    const req = createMockReq({
      method: 'GET',
      url: '/api/resumes',
      headers: { authorization: `Bearer ${forgedJwt}` },
    });
    const res = createMockRes();
    await handler(req, res);

    assert.equal(res.statusCode, 401);
  });

  it('fails closed on /api/send-mail when MAIL_API_KEY is not configured', async () => {
    const prevKey = process.env.MAIL_API_KEY;
    delete process.env.MAIL_API_KEY;
    try {
      const req = createMockReq({
        method: 'POST',
        url: '/api/send-mail',
        body: { to: 'a@b.com', subject: 'hi', html: '<p>test</p>' },
      });
      const res = createMockRes();
      await handler(req, res);
      assert.equal(res.statusCode, 503);
    } finally {
      if (prevKey !== undefined) process.env.MAIL_API_KEY = prevKey;
    }
  });

  it('does not fabricate hardcoded score 78 on /api/ai-analyze-resume when AI key is unset', async () => {
    const req = createMockReq({
      method: 'POST',
      url: '/api/ai-analyze-resume',
      headers: { authorization: 'Bearer demo-session-token-valid' },
      body: {
        resumeText: 'Experienced React and TypeScript developer with Node.js and PostgreSQL skills across 3 production apps.',
        targetRole: 'Full Stack Developer',
      },
    });
    const res = createMockRes();
    await handler(req, res);

    assert.equal(res.statusCode, 503);
    const data = JSON.parse(res.body);
    assert.equal(data.isAiGenerated, false);
    assert.equal(data.aiAvailable, false);
    assert.equal(data.atsScore, undefined);
  });

  it('verifies pdf-parse exports PDFParse class rather than failing on .default', async () => {
    const pdfMod = await import('pdf-parse');
    assert.equal(typeof pdfMod.PDFParse, 'function');
  });
});
