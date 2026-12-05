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

  it('rejects unauthenticated callers on /api/ai-match-job, /api/ai-generate-questions, and /api/ai-generate-roadmap with 401', async () => {
    for (const url of ['/api/ai-match-job', '/api/ai-generate-questions', '/api/ai-generate-roadmap']) {
      const req = createMockReq({ method: 'POST', url, body: { role: 'Full Stack Developer' } });
      const res = createMockRes();
      await handler(req, res);
      assert.equal(res.statusCode, 401, `Expected 401 for unauthenticated ${url}`);
    }
  });

  it('fails closed with 503 and isAiGenerated=false on /api/ai-match-job, /api/ai-generate-questions, /api/ai-generate-roadmap when AI key is unset', async () => {
    const cases = [
      {
        url: '/api/ai-match-job',
        body: { jobTitle: 'Backend Dev', jobDescription: 'Looking for PostgreSQL, Node.js, TypeScript experience.' },
      },
      {
        url: '/api/ai-generate-questions',
        body: { role: 'Backend Developer', difficulty: 'intermediate', count: 3 },
      },
      {
        url: '/api/ai-generate-roadmap',
        body: { targetRole: 'Backend Developer', skillLevel: 'intermediate', currentSkills: ['Node.js'] },
      },
    ];

    for (const c of cases) {
      const req = createMockReq({
        method: 'POST',
        url: c.url,
        headers: { authorization: 'Bearer demo-session-token-valid' },
        body: c.body,
      });
      const res = createMockRes();
      await handler(req, res);
      assert.equal(res.statusCode, 503, `Expected 503 on ${c.url}`);
      const data = JSON.parse(res.body);
      assert.equal(data.isAiGenerated, false);
      assert.equal(data.aiAvailable, false);
    }
  });

  it('returns 400 on malformed JSON payload instead of crashing with 500', async () => {
    const req = createMockReq({
      method: 'POST',
      url: '/api/signup-request',
      body: '{invalid-json',
    });
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 400);
  });

  it('applies strict CORS origin allowlisting instead of wildcard * for untrusted origins', async () => {
    const trustedReq = createMockReq({
      method: 'GET',
      url: '/api/health',
      headers: { origin: 'https://career-boost-ai-nine.vercel.app' },
    });
    const trustedRes = createMockRes();
    await handler(trustedReq, trustedRes);
    assert.equal(trustedRes.getHeader('access-control-allow-origin'), 'https://career-boost-ai-nine.vercel.app');

    const untrustedReq = createMockReq({
      method: 'GET',
      url: '/api/health',
      headers: { origin: 'https://malicious.example.com' },
    });
    const untrustedRes = createMockRes();
    await handler(untrustedReq, untrustedRes);
    assert.equal(untrustedRes.getHeader('access-control-allow-origin'), undefined);
  });
});
