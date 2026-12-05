import fs from 'node:fs';
import formidable from 'formidable';
import supabase, { isServerSupabaseConfigured } from '../server/api/_supabase.js';
import { applyCors, readJsonBody } from '../server/api/_http.js';
import { createOtpCode, createSignedToken, hashOtp, verifySignedToken } from '../server/api/_tokens.js';
import { sendMail, getAppUrl, isSmtpConfigured } from '../server/api/_mailer.js';
import { buildSignupVerificationEmail, buildPasswordResetEmail } from '../server/api/_templates.js';
import { getAiConfig, callAiCompletion, parseModelJson } from '../server/api/_ai.js';

const IS_PRODUCTION = Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');
const MAX_JSON_BODY_BYTES = 2 * 1024 * 1024;
const rateLimitStore = new Map();

function pickFields(source, allowedKeys) {
    const clean = {};
    if (!source || typeof source !== 'object') return clean;
    for (const key of allowedKeys) {
        if (source[key] !== undefined) {
            clean[key] = source[key];
        }
    }
    return clean;
}

function getClientIp(req) {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.length > 0) {
        return forwarded.split(',')[0].trim();
    }
    return req.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(req, res, routeName) {
    const now = Date.now();
    const ip = getClientIp(req);

    const isAuthRoute = ['signup-request', 'signup-verify', 'password-reset-request', 'password-reset-complete', 'send-mail'].includes(routeName);
    const isAiOrUpload = [
        'ai-evaluate-interview',
        'ai-analyze-resume',
        'analyze-resume',
        'ai-match-job',
        'ai-generate-questions',
        'ai-generate-roadmap',
        'parse-resume',
        'parse-resume-file',
    ].includes(routeName);

    const windowMs = isAuthRoute ? 15 * 60 * 1000 : 60 * 1000;
    const maxRequests = isAuthRoute ? 15 : isAiOrUpload ? 25 : 100;
    const bucketKey = `${ip}:${isAuthRoute ? 'auth' : isAiOrUpload ? 'ai' : 'api'}`;

    const entry = rateLimitStore.get(bucketKey);
    if (!entry || now > entry.resetAt) {
        rateLimitStore.set(bucketKey, { count: 1, resetAt: now + windowMs });
        if (rateLimitStore.size > 5000) {
            for (const [k, v] of rateLimitStore.entries()) {
                if (now > v.resetAt) rateLimitStore.delete(k);
            }
        }
        return true;
    }

    if (entry.count >= maxRequests) {
        const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
        res.setHeader('Retry-After', String(retryAfterSec));
        res.status(429).json({
            error: `Too many requests. Please wait ${retryAfterSec} seconds and try again.`,
        });
        return false;
    }

    entry.count += 1;
    return true;
}

function setCorsHeaders(req, res) {
    applyCors(res, req);
}

function getRouteName(req) {
    const url = new URL(req.url || '/', 'http://localhost');
    return url.pathname.replace(/^\/api\//, '').replace(/\/$/, '');
}

async function readRawBody(req) {
    const chunks = [];
    let totalBytes = 0;
    for await (const chunk of req) {
        const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
        totalBytes += buf.length;
        if (totalBytes > MAX_JSON_BODY_BYTES) {
            throw new Error('Request payload too large');
        }
        chunks.push(buf);
    }
    return Buffer.concat(chunks);
}

async function parseRequestBody(req) {
    const url = new URL(req.url || '/', 'http://localhost');
    req.query = Object.fromEntries(url.searchParams.entries());

    const contentType = String(req.headers['content-type'] || '');
    if (!req.method || ['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        req.body = {};
        return;
    }

    if (contentType.includes('multipart/form-data')) {
        req.body = {};
        return;
    }

    const rawBody = await readRawBody(req);
    if (!rawBody.length) {
        req.body = {};
        return;
    }

    if (contentType.includes('application/json')) {
        try {
            req.body = JSON.parse(rawBody.toString('utf8'));
        } catch {
            throw new Error('Invalid JSON payload');
        }
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
        req.body = Object.fromEntries(new URLSearchParams(rawBody.toString('utf8')));
    } else {
        req.body = rawBody;
    }
}

async function getAuthenticatedUser(req, allowDemo = false) {
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
        throw new Error('Unauthorized');
    }

    if (isServerSupabaseConfigured) {
        const { data: { user }, error } = await supabase.auth.getUser(token);
        if (!error && user) {
            return user;
        }
        if (allowDemo && !IS_PRODUCTION && token === 'demo-session-token-valid') {
            return { id: 'demo-user-1', email: 'demo@careerboost.ai', isDemo: true };
        }
        throw new Error('Unauthorized');
    }

    if (allowDemo && !IS_PRODUCTION && token === 'demo-session-token-valid') {
        return { id: 'demo-user-1', email: 'demo@careerboost.ai', isDemo: true };
    }

    throw new Error('Unauthorized');
}

async function parseResumeHandler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const user = await getAuthenticatedUser(req, true);
    const form = formidable({ maxFileSize: 5 * 1024 * 1024, multiples: false });

    let data;
    try {
        data = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) return reject(err);
                resolve({ fields, files });
            });
        });
    } catch (parseErr) {
        const status = parseErr?.httpCode || 400;
        return res.status(status).json({
            error: parseErr?.message || 'Invalid file upload. Maximum allowed size is 5 MB.',
        });
    }

    const rawFile = data.files.file || data.files.resume || Object.values(data.files)[0];
    const file = Array.isArray(rawFile) ? rawFile[0] : rawFile;

    if (!file || !file.filepath) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    try {
        const fileBuffer = fs.readFileSync(file.filepath);
        const originalFilename = String(file.originalFilename || 'resume').toLowerCase();
        const safeFilename = originalFilename.replace(/[^a-z0-9._-]/g, '_');

        const isPdf = originalFilename.endsWith('.pdf') || file.mimetype === 'application/pdf';
        const isDocx =
            originalFilename.endsWith('.docx') ||
            file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        const isTxt = originalFilename.endsWith('.txt') || file.mimetype === 'text/plain';

        if (!isPdf && !isDocx && !isTxt) {
            return res.status(400).json({ error: 'Unsupported file type. Please upload PDF, DOCX, or TXT.' });
        }

        // Store validated file in user's private storage folder when Supabase admin is configured (real users only)
        if (isServerSupabaseConfigured && !user.isDemo) {
            try {
                const storagePath = `${user.id}/${Date.now()}_${safeFilename}`;
                await supabase.storage.from('resumes').upload(storagePath, fileBuffer, {
                    contentType: file.mimetype || 'application/octet-stream',
                    upsert: false,
                });
            } catch (storageErr) {
                console.warn('Supabase storage upload skipped:', storageErr.message);
            }
        }

        if (isPdf) {
            const { PDFParse } = await import('pdf-parse');
            const parser = new PDFParse({ data: fileBuffer });
            try {
                const result = await parser.getText();
                return res.status(200).json({ text: result?.text || '' });
            } finally {
                await parser.destroy().catch(() => {});
            }
        }

        if (isDocx) {
            const mammoth = await import('mammoth');
            const result = await mammoth.extractRawText({ buffer: fileBuffer });
            return res.status(200).json({ text: result?.value || '' });
        }

        return res.status(200).json({ text: fileBuffer.toString('utf8') });
    } finally {
        await fs.promises.unlink(file.filepath).catch(() => {});
    }
}

async function signupRequest(req, res) {
    applyCors(res, req);
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const { email } = await readJsonBody(req);
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const normalizedEmail = String(email).trim().toLowerCase();
    const code = createOtpCode();
    const verificationToken = createSignedToken(
        {
            purpose: 'signup-verification',
            email: normalizedEmail,
            codeHash: hashOtp(normalizedEmail, code),
        },
        15
    );

    const appUrl = getAppUrl(req);
    const verifyUrl = `${appUrl}/auth?mode=verify`;

    if (isSmtpConfigured()) {
        const { subject, html, text } = buildSignupVerificationEmail({
            code,
            expiresInMinutes: 15,
            verifyUrl,
        });

        await sendMail({ to: normalizedEmail, subject, html, text });

        return res.status(200).json({
            verificationToken,
            expiresInMinutes: 15,
            message: 'Verification code sent.',
        });
    }

    // In local development only when SMTP is unconfigured, allow testing
    if (!IS_PRODUCTION) {
        console.log(`[CareerBoost Auth] Verification Code generated for ${normalizedEmail}`);
        return res.status(200).json({
            verificationToken,
            expiresInMinutes: 15,
            devCode: code,
            message: 'Verification code generated for local development.',
        });
    }

    return res.status(503).json({
        error: 'Email delivery is not configured on this server.',
    });
}

async function signupVerify(req, res) {
    applyCors(res, req);
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const { verificationToken, code, password } = await readJsonBody(req);
    if (!verificationToken || !code || !password) {
        return res.status(400).json({ error: 'Verification token, code, and password are required' });
    }
    if (!isServerSupabaseConfigured) {
        return res.status(503).json({ error: 'Authentication service is not configured on the server.' });
    }

    const payload = verifySignedToken(verificationToken);
    if (payload.purpose !== 'signup-verification') {
        return res.status(400).json({ error: 'Invalid verification token' });
    }

    const expectedCodeHash = hashOtp(payload.email, String(code).trim());
    if (expectedCodeHash !== payload.codeHash) {
        return res.status(400).json({ error: 'Incorrect verification code' });
    }

    const { data, error } = await supabase.auth.admin.createUser({
        email: payload.email,
        password,
        email_confirm: true,
    });

    if (error || !data?.user) {
        return res.status(400).json({ error: error?.message || 'Unable to create user' });
    }

    await supabase.from('profiles').upsert(
        { user_id: data.user.id, full_name: payload.email.split('@')[0] },
        { onConflict: 'user_id' }
    );

    return res.status(200).json({ message: 'Email verified successfully.', userId: data.user.id });
}

async function passwordResetRequest(req, res) {
    applyCors(res, req);
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    if (!isServerSupabaseConfigured) {
        return res.status(503).json({ error: 'Password reset service is not configured on the server.' });
    }

    const { email } = await readJsonBody(req);
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const normalizedEmail = String(email).trim().toLowerCase();
    const pageSize = 100;
    let page = 1;
    let user = null;

    try {
        while (!user) {
            const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: pageSize });
            if (error) throw error;

            user = data.users.find((entry) => entry.email?.toLowerCase() === normalizedEmail);
            if (user || data.users.length < pageSize) break;
            page += 1;
        }
    } catch (err) {
        console.warn('Could not list users via admin API:', err.message);
    }

    if (!user) {
        return res.status(200).json({ message: 'If the email exists, a password reset link has been sent.' });
    }

    const resetToken = createSignedToken({ purpose: 'password-reset', email: normalizedEmail, userId: user.id }, 30);
    const appUrl = getAppUrl(req);
    const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;

    if (isSmtpConfigured()) {
        const { subject, html, text } = buildPasswordResetEmail({ resetUrl, expiresInMinutes: 30 });
        await sendMail({ to: normalizedEmail, subject, html, text });
    } else {
        console.log('[CareerBoost Auth] Password reset requested, but SMTP is not configured.');
    }

    return res.status(200).json({ message: 'If the email exists, a password reset link has been sent.' });
}

async function passwordResetComplete(req, res) {
    applyCors(res, req);
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    if (!isServerSupabaseConfigured) {
        return res.status(503).json({ error: 'Password reset service is not configured on the server.' });
    }

    const { token, password } = await readJsonBody(req);
    if (!token || !password || String(password).length < 8) {
        return res.status(400).json({ error: 'Reset token and a password of at least 8 characters are required' });
    }

    const payload = verifySignedToken(token);
    if (payload.purpose !== 'password-reset') {
        return res.status(400).json({ error: 'Invalid reset token' });
    }

    const { data, error } = await supabase.auth.admin.updateUserById(payload.userId, { password });
    if (error) return res.status(400).json({ error: error.message });

    return res.status(200).json({ message: 'Password updated successfully.', userId: data.user.id });
}

async function sendMailRoute(req, res) {
    applyCors(res, req);
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const mailApiKey = process.env.MAIL_API_KEY;
    if (!mailApiKey) {
        return res.status(503).json({ error: 'Mail relay is disabled: MAIL_API_KEY is not configured.' });
    }
    if (req.headers['x-mail-api-key'] !== mailApiKey) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    const { to, subject, html, text, replyTo } = await readJsonBody(req);
    if (!to || !subject || !html) return res.status(400).json({ error: 'to, subject, and html are required' });

    await sendMail({ to, subject, html, text, replyTo });
    return res.status(200).json({ message: 'Email sent.' });
}

// -----------------------------------------------------------------------------
// AI Integration Routes (Server-Side, Secure Keys)
// -----------------------------------------------------------------------------
async function aiStatusRoute(req, res) {
    const config = getAiConfig();
    return res.status(200).json({
        isConfigured: config.isConfigured,
        provider: config.provider || 'none',
        model: config.model,
    });
}

async function aiEvaluateInterviewRoute(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    await getAuthenticatedUser(req, true);

    const { role, difficulty = 'intermediate', question, answer } = await readJsonBody(req);
    const cleanQuestion = typeof question === 'string' ? question.trim() : String(question?.text || '').trim();
    const cleanAnswer = String(answer || '').trim();
    if (!cleanQuestion || !cleanAnswer) {
        return res.status(400).json({ error: 'question and answer are required' });
    }

    const config = getAiConfig();

    if (config.isConfigured) {
        const systemPrompt = `You are a senior hiring interviewer evaluating candidates for ${role} (${difficulty} level).
Evaluate the candidate's actual answer thoroughly and return ONLY a valid JSON object with EXACTLY these keys:
{
  "score": <number between 0 and 100>,
  "feedback": "<concise 2-sentence assessment of clarity, relevance, and depth>",
  "suggestions": ["<actionable recommendation 1>", "<actionable recommendation 2>"],
  "strengths": ["<strength 1>", "<strength 2>"],
  "weaknesses": ["<area for improvement>"],
  "confidence": <float between 0.1 and 1.0>
}`;

        const userPrompt = `Role: ${role}
Difficulty: ${difficulty}
Interview Question: ${cleanQuestion.slice(0, 1000)}
Candidate Answer: ${cleanAnswer.slice(0, 4000)}`;

        const aiResponse = await callAiCompletion({
            systemPrompt,
            userPrompt,
            temperature: 0.3,
            maxTokens: 800,
        });

        if (aiResponse.success) {
            const parsed = parseModelJson(aiResponse.content, null);
            if (parsed && typeof parsed.score === 'number') {
                return res.status(200).json({
                    ...parsed,
                    aiAvailable: true,
                    isAiGenerated: true,
                    provider: aiResponse.provider,
                });
            }
        }

        return res.status(502).json({
            aiAvailable: false,
            isAiGenerated: false,
            provider: 'none',
            error: aiResponse.reason || 'AI evaluation failed or timed out.',
        });
    }

    return res.status(503).json({
        aiAvailable: false,
        isAiGenerated: false,
        provider: 'none',
        error: 'AI API key is not configured on the server. Using client-side rule checker instead.',
    });
}

async function aiAnalyzeResumeRoute(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    await getAuthenticatedUser(req, true);

    const { resumeText, targetRole = 'Full Stack Developer', jobDescription = '' } = await readJsonBody(req);
    const cleanResume = String(resumeText || '').trim();
    if (!cleanResume || cleanResume.length < 30) {
        return res.status(400).json({ error: 'Resume text must be at least 30 characters.' });
    }

    const config = getAiConfig();

    if (config.isConfigured) {
        const systemPrompt = `You are a helpful career advisor and technical recruiter.
Evaluate this resume for the role "${String(targetRole).slice(0, 120)}" and optional job description using plain, simple English.
Return ONLY a valid JSON object with EXACTLY these keys:
{
  "score": <number 0-100>,
  "missingSkills": ["<skill1>", "<skill2>", "<skill3>"],
  "strengths": ["<strength1>", "<strength2>"],
  "suggestions": ["<suggestion1>", "<suggestion2>", "<suggestion3>"],
  "improvedBullets": ["<rewritten impact bullet 1>", "<rewritten impact bullet 2>"]
}`;

        const userPrompt = `Target Role: ${String(targetRole).slice(0, 120)}
Job Description: ${String(jobDescription || '').slice(0, 2000) || 'Standard industry requirements for ' + String(targetRole).slice(0, 120)}
Resume Content:
${cleanResume.slice(0, 4500)}`;

        const aiResponse = await callAiCompletion({
            systemPrompt,
            userPrompt,
            temperature: 0.3,
            maxTokens: 1100,
        });

        if (aiResponse.success) {
            const parsed = parseModelJson(aiResponse.content, null);
            const rawScore = typeof parsed?.score === 'number' ? parsed.score : parsed?.atsScore;
            if (parsed && typeof rawScore === 'number') {
                const clampedScore = Math.max(0, Math.min(100, Math.round(rawScore)));
                return res.status(200).json({
                    score: clampedScore,
                    atsScore: clampedScore,
                    missingSkills: Array.isArray(parsed.missingSkills) ? parsed.missingSkills : [],
                    strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
                    suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
                    improvedBullets: Array.isArray(parsed.improvedBullets) ? parsed.improvedBullets : [],
                    aiAvailable: true,
                    isAiGenerated: true,
                    provider: aiResponse.provider,
                });
            }
        }

        return res.status(502).json({
            aiAvailable: false,
            isAiGenerated: false,
            provider: 'none',
            error: aiResponse.reason || 'AI resume check failed or timed out.',
        });
    }

    return res.status(503).json({
        aiAvailable: false,
        isAiGenerated: false,
        provider: 'none',
        error: 'AI API key is not configured on the server. Using local rule-based resume checker.',
    });
}

async function aiMatchJobRoute(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    await getAuthenticatedUser(req, true);

    const { jobTitle = 'Target Role', company = '', jobDescription = '', skills = [], resumeText = '' } = await readJsonBody(req);
    const cleanJd = String(jobDescription || '').trim();
    if (!cleanJd || cleanJd.length < 20) {
        return res.status(400).json({ error: 'Job description must be at least 20 characters.' });
    }

    const config = getAiConfig();
    if (!config.isConfigured) {
        return res.status(503).json({
            aiAvailable: false,
            isAiGenerated: false,
            provider: 'none',
            error: 'AI API key is not configured on the server. Using local skill matcher instead.',
        });
    }

    const candidateSkills = Array.isArray(skills) ? skills.map(String).slice(0, 40) : [];
    const systemPrompt = `You are a technical recruiter comparing a candidate profile against a job description.
Return ONLY valid JSON with EXACTLY these keys:
{
  "matchPercentage": <integer 0-100>,
  "matchingSkills": ["<matched skill>"],
  "missingSkills": ["<missing skill>"],
  "explanation": "<2 concise sentences explaining fit based only on evidence>",
  "recommendations": ["<actionable recommendation 1>", "<actionable recommendation 2>"]
}`;

    const userPrompt = `Role: ${String(jobTitle).slice(0, 120)}${company ? ` at ${String(company).slice(0, 100)}` : ''}
Candidate Skills: ${candidateSkills.join(', ') || 'See resume content'}
Candidate Resume Summary: ${String(resumeText || '').slice(0, 2500)}
Job Description:
${cleanJd.slice(0, 3000)}`;

    const aiResponse = await callAiCompletion({
        systemPrompt,
        userPrompt,
        temperature: 0.25,
        maxTokens: 900,
    });

    if (aiResponse.success) {
        const parsed = parseModelJson(aiResponse.content, null);
        if (parsed && typeof parsed.matchPercentage === 'number') {
            const clamped = Math.max(0, Math.min(100, Math.round(parsed.matchPercentage)));
            return res.status(200).json({
                matchPercentage: clamped,
                matchingSkills: Array.isArray(parsed.matchingSkills) ? parsed.matchingSkills : [],
                missingSkills: Array.isArray(parsed.missingSkills) ? parsed.missingSkills : [],
                explanation: typeof parsed.explanation === 'string' ? parsed.explanation : '',
                recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
                aiAvailable: true,
                isAiGenerated: true,
                provider: aiResponse.provider,
            });
        }
    }

    return res.status(502).json({
        aiAvailable: false,
        isAiGenerated: false,
        provider: 'none',
        error: aiResponse.reason || 'AI job matching failed or timed out.',
    });
}

async function aiGenerateQuestionsRoute(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    await getAuthenticatedUser(req, true);

    const { role = 'Full Stack Developer', difficulty = 'intermediate', category = 'All-Around', count = 3 } = await readJsonBody(req);
    const questionCount = Math.max(1, Math.min(10, Number(count) || 3));

    const config = getAiConfig();
    if (!config.isConfigured) {
        return res.status(503).json({
            aiAvailable: false,
            isAiGenerated: false,
            provider: 'none',
            error: 'AI API key is not configured on the server. Using curated question bank instead.',
        });
    }

    const systemPrompt = `You are a senior technical interviewer generating ${questionCount} realistic interview questions for ${String(role).slice(0, 100)} (${difficulty} level, focus: ${category}).
Return ONLY a valid JSON object:
{
  "questions": [
    {
      "text": "<clear interview question>",
      "category": "<Technical|Architecture|System Design|Behavioral|JavaScript|React|Backend|Databases>",
      "expectedKeywords": ["<keyword1>", "<keyword2>", "<keyword3>", "<keyword4>"],
      "timeLimit": 120
    }
  ]
}`;

    const aiResponse = await callAiCompletion({
        systemPrompt,
        userPrompt: `Generate ${questionCount} distinct interview questions for ${role} at ${difficulty} level focusing on ${category}.`,
        temperature: 0.5,
        maxTokens: 1200,
    });

    if (aiResponse.success) {
        const parsed = parseModelJson(aiResponse.content, null);
        if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
            const sanitized = parsed.questions.slice(0, questionCount).map((q, idx) => ({
                id: `ai-q-${Date.now()}-${idx}`,
                role,
                difficulty,
                category: typeof q.category === 'string' ? q.category : category,
                text: String(q.text || '').trim(),
                expectedKeywords: Array.isArray(q.expectedKeywords) ? q.expectedKeywords.map(String) : [],
                timeLimit: typeof q.timeLimit === 'number' ? Math.max(60, Math.min(300, q.timeLimit)) : 120,
            })).filter((q) => q.text.length > 10);

            if (sanitized.length > 0) {
                return res.status(200).json({
                    questions: sanitized,
                    aiAvailable: true,
                    isAiGenerated: true,
                    provider: aiResponse.provider,
                });
            }
        }
    }

    return res.status(502).json({
        aiAvailable: false,
        isAiGenerated: false,
        provider: 'none',
        error: aiResponse.reason || 'AI question generation failed or timed out.',
    });
}

async function aiGenerateRoadmapRoute(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    await getAuthenticatedUser(req, true);

    const { targetRole = 'Full Stack Developer', skillLevel = 'intermediate', careerGoal = '', currentSkills = [] } = await readJsonBody(req);
    const config = getAiConfig();
    if (!config.isConfigured) {
        return res.status(503).json({
            aiAvailable: false,
            isAiGenerated: false,
            provider: 'none',
            error: 'AI API key is not configured on the server. Using curated roadmap curriculum instead.',
        });
    }

    const safeSkills = Array.isArray(currentSkills) ? currentSkills.map(String).slice(0, 30) : [];
    const systemPrompt = `You are a principal engineering mentor creating a personalized career learning roadmap.
Use ONLY real HTTPS official documentation URLs (e.g. https://react.dev, https://developer.mozilla.org, https://nodejs.org, https://www.postgresql.org/docs, https://docs.docker.com, https://www.typescriptlang.org/docs, https://kubernetes.io/docs).
Return ONLY a valid JSON object:
{
  "matchPercentage": <integer 0-100>,
  "missingSkills": ["<skill1>", "<skill2>"],
  "steps": [
    {
      "id": "step-1",
      "title": "<milestone title>",
      "description": "<clear practical summary>",
      "level": "<beginner|intermediate|advanced>",
      "phase": "<Phase 1: ...>",
      "completed": false,
      "priority": "<high|recommended|optional>",
      "relatedSkill": "<skill>",
      "projectIdea": "<hands-on practice project>",
      "resources": [{ "name": "<resource title>", "url": "https://...", "type": "docs" }]
    }
  ]
}`;

    const aiResponse = await callAiCompletion({
        systemPrompt,
        userPrompt: `Target Role: ${String(targetRole).slice(0, 120)}
Experience Level: ${skillLevel}
Career Goal: ${String(careerGoal || '').slice(0, 200)}
Current Skills: ${safeSkills.join(', ') || 'None specified'}`,
        temperature: 0.35,
        maxTokens: 1600,
    });

    if (aiResponse.success) {
        const parsed = parseModelJson(aiResponse.content, null);
        if (parsed && Array.isArray(parsed.steps) && parsed.steps.length > 0) {
            const sanitizedSteps = parsed.steps.slice(0, 12).map((step, idx) => ({
                id: `step-${idx + 1}`,
                title: String(step.title || `Milestone ${idx + 1}`),
                description: String(step.description || ''),
                level: ['beginner', 'intermediate', 'advanced'].includes(step.level) ? step.level : skillLevel,
                phase: String(step.phase || 'Phase 1: Core Foundations'),
                completed: false,
                priority: ['high', 'recommended', 'optional'].includes(step.priority) ? step.priority : 'recommended',
                relatedSkill: typeof step.relatedSkill === 'string' ? step.relatedSkill : undefined,
                projectIdea: typeof step.projectIdea === 'string' ? step.projectIdea : undefined,
                resources: Array.isArray(step.resources)
                    ? step.resources
                          .filter((r) => typeof r?.url === 'string' && r.url.startsWith('https://'))
                          .map((r) => ({ name: String(r.name || 'Documentation'), url: r.url, type: r.type || 'docs' }))
                    : [],
            }));

            return res.status(200).json({
                matchPercentage: Math.max(0, Math.min(100, Math.round(Number(parsed.matchPercentage) || 50))),
                missingSkills: Array.isArray(parsed.missingSkills) ? parsed.missingSkills.map(String) : [],
                steps: sanitizedSteps,
                aiAvailable: true,
                isAiGenerated: true,
                provider: aiResponse.provider,
            });
        }
    }

    return res.status(502).json({
        aiAvailable: false,
        isAiGenerated: false,
        provider: 'none',
        error: aiResponse.reason || 'AI roadmap generation failed or timed out.',
    });
}

// -----------------------------------------------------------------------------
// Database Entity Routes (Whitelisted Fields + Strict User Ownership)
// -----------------------------------------------------------------------------
function ensureServerSupabaseConfigured(res) {
    if (!isServerSupabaseConfigured) {
        res.status(503).json({ error: 'Database service is not configured on the server.' });
        return false;
    }
    return true;
}

async function profileRoute(req, res) {
    const user = await getAuthenticatedUser(req);
    if (!ensureServerSupabaseConfigured(res)) return;

    if (req.method === 'GET') {
        let { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle();
        if (!profile) {
            const { data: newProfile } = await supabase
                .from('profiles')
                .insert({ user_id: user.id, full_name: user.email?.split('@')[0] || 'Developer' })
                .select()
                .single();
            profile = newProfile;
        }

        let { data: stats } = await supabase.from('user_stats').select('*').eq('user_id', user.id).maybeSingle();
        if (!stats) {
            const { data: newStats } = await supabase
                .from('user_stats')
                .insert({ user_id: user.id, xp: 50, level: 1 })
                .select()
                .single();
            stats = newStats;
        }

        const { data: resumes } = await supabase
            .from('resumes')
            .select('id, ats_score, created_at, title')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

        const { data: interviews } = await supabase
            .from('interviews')
            .select('id, score, created_at, role')
            .eq('user_id', user.id)
            .not('score', 'is', null)
            .order('created_at', { ascending: false });

        const avgScore = resumes?.length
            ? Math.round(resumes.reduce((sum, item) => sum + item.ats_score, 0) / resumes.length)
            : 0;
        const avgInterviewScore = interviews?.length
            ? Math.round(interviews.reduce((sum, item) => sum + item.score, 0) / interviews.length)
            : 0;

        const timeline = [
            ...(resumes || []).map((r) => ({ type: 'resume', title: r.title, date: r.created_at, score: r.ats_score })),
            ...(interviews || []).map((i) => ({ type: 'interview', title: i.role, date: i.created_at, score: i.score })),
        ]
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 5);

        const trendData = (resumes || []).slice(0, 10).reverse().map((r, index) => ({ name: `R${index + 1}`, score: r.ats_score }));

        return res.status(200).json({
            ...profile,
            xp: stats?.xp || 0,
            level: Math.floor((stats?.xp || 0) / 100) + 1,
            stats: {
                resumes: resumes?.length || 0,
                avgScore,
                interviews: interviews?.length || 0,
                avgInterviewScore,
            },
            timeline,
            trendData,
        });
    }

    if (req.method === 'PUT' || req.method === 'POST') {
        const body = await readJsonBody(req);
        const safeFields = pickFields(body, [
            'full_name',
            'headline',
            'bio',
            'target_role',
            'experience_level',
            'skills',
            'resume_text',
        ]);
        const { data, error } = await supabase
            .from('profiles')
            .upsert({ ...safeFields, user_id: user.id, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
            .select()
            .single();

        if (error) throw error;
        return res.status(200).json(data);
    }

    return res.status(405).json({ error: 'Method not allowed' });
}

async function jobsRoute(req, res) {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
    if (!ensureServerSupabaseConfigured(res)) return;

    const { skills, location, type } = req.query;
    const { data, error } = await supabase.from('jobs').select('*');
    if (error) {
        const missingTable = error.code === 'PGRST205' || /Could not find the table ['"]?public\.jobs['"]?/i.test(error.message || '');
        if (missingTable) return res.status(200).json([]);
        throw error;
    }

    let filtered = data || [];
    if (type) filtered = filtered.filter((job) => job.type?.toLowerCase().includes(String(type).toLowerCase()));
    if (location) filtered = filtered.filter((job) => job.location?.toLowerCase().includes(String(location).toLowerCase()));

    if (skills) {
        const skillArray = String(skills).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
        filtered = filtered
            .map((job) => {
                const jobSkills = (job.required_skills || job.skills_required || []).map((skill) => String(skill).toLowerCase());
                const matches = skillArray.filter((skill) => jobSkills.some((js) => js.includes(skill) || skill.includes(js)));
                const match_percentage = jobSkills.length > 0 ? Math.round((matches.length / jobSkills.length) * 100) : 0;
                return { ...job, match_percentage };
            })
            .sort((a, b) => b.match_percentage - a.match_percentage);

        return res.status(200).json(filtered);
    }

    return res.status(200).json(filtered);
}

async function savedJobsRoute(req, res) {
    const user = await getAuthenticatedUser(req);
    if (!ensureServerSupabaseConfigured(res)) return;

    if (req.method === 'GET') {
        const { data, error } = await supabase.from('saved_jobs').select('job_id').eq('user_id', user.id);
        if (error) throw error;
        return res.status(200).json(data.map((item) => item.job_id));
    }

    if (req.method === 'POST') {
        const { job_id, match_score, notes } = await readJsonBody(req);
        if (!job_id) return res.status(400).json({ error: 'job_id is required' });
        const { data, error } = await supabase
            .from('saved_jobs')
            .upsert({ user_id: user.id, job_id, match_score: match_score || 0, notes }, { onConflict: 'user_id,job_id' })
            .select();
        if (error) throw error;
        return res.status(201).json(data);
    }

    if (req.method === 'DELETE') {
        const { job_id } = await readJsonBody(req);
        if (!job_id) return res.status(400).json({ error: 'job_id is required' });
        const { error } = await supabase.from('saved_jobs').delete().eq('user_id', user.id).eq('job_id', job_id);
        if (error) throw error;
        return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
}

async function jobMatchesRoute(req, res) {
    const user = await getAuthenticatedUser(req);
    if (!ensureServerSupabaseConfigured(res)) return;

    if (req.method === 'GET') {
        const { data, error } = await supabase
            .from('job_matches')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });
        if (error) throw error;
        return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
        const body = await readJsonBody(req);
        const safeFields = pickFields(body, [
            'id',
            'job_title',
            'company',
            'match_percentage',
            'matching_skills',
            'missing_skills',
            'recommendations',
            'job_description',
        ]);
        const { data, error } = await supabase
            .from('job_matches')
            .insert({ ...safeFields, user_id: user.id })
            .select()
            .single();
        if (error) throw error;
        return res.status(201).json(data);
    }

    if (req.method === 'DELETE') {
        const { id } = await readJsonBody(req);
        if (!id) return res.status(400).json({ error: 'id is required' });
        const { error } = await supabase.from('job_matches').delete().eq('id', id).eq('user_id', user.id);
        if (error) throw error;
        return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
}

async function interviewsRoute(req, res) {
    const user = await getAuthenticatedUser(req);
    if (!ensureServerSupabaseConfigured(res)) return;

    if (req.method === 'GET') {
        const { data, error } = await supabase
            .from('interviews')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });
        if (error) throw error;
        return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
        const body = await readJsonBody(req);
        const safeFields = pickFields(body, [
            'id',
            'role',
            'difficulty',
            'category',
            'score',
            'questions',
            'answers',
            'feedbacks',
            'suggestions',
            'summary',
        ]);
        const { data, error } = await supabase
            .from('interviews')
            .insert({ ...safeFields, user_id: user.id })
            .select()
            .single();
        if (error) throw error;
        return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
        const { id, ...rawUpdates } = await readJsonBody(req);
        if (!id) return res.status(400).json({ error: 'id is required' });
        const safeUpdates = pickFields(rawUpdates, [
            'role',
            'difficulty',
            'category',
            'score',
            'questions',
            'answers',
            'feedbacks',
            'suggestions',
            'summary',
        ]);
        const { data, error } = await supabase
            .from('interviews')
            .update(safeUpdates)
            .eq('id', id)
            .eq('user_id', user.id)
            .select()
            .single();
        if (error) throw error;
        return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
        const { id } = await readJsonBody(req);
        if (!id) return res.status(400).json({ error: 'id is required' });
        const { error } = await supabase.from('interviews').delete().eq('id', id).eq('user_id', user.id);
        if (error) throw error;
        return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
}

async function resumesRoute(req, res) {
    const user = await getAuthenticatedUser(req);
    if (!ensureServerSupabaseConfigured(res)) return;

    if (req.method === 'GET') {
        const { data, error } = await supabase
            .from('resumes')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });
        if (error) throw error;
        return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
        const body = await readJsonBody(req);
        const safeFields = pickFields(body, [
            'id',
            'title',
            'content',
            'target_role',
            'ats_score',
            'missing_skills',
            'strengths',
            'suggestions',
        ]);
        const { data, error } = await supabase
            .from('resumes')
            .insert({ ...safeFields, user_id: user.id })
            .select()
            .single();
        if (error) throw error;
        return res.status(201).json(data);
    }

    if (req.method === 'DELETE') {
        const { id } = await readJsonBody(req);
        if (!id) return res.status(400).json({ error: 'id is required' });
        const { error } = await supabase.from('resumes').delete().eq('id', id).eq('user_id', user.id);
        if (error) throw error;
        return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
}

async function roadmapsRoute(req, res) {
    const user = await getAuthenticatedUser(req);
    if (!ensureServerSupabaseConfigured(res)) return;

    if (req.method === 'GET') {
        const { data, error } = await supabase
            .from('roadmaps')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });
        if (error) throw error;
        return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
        const body = await readJsonBody(req);
        const safeFields = pickFields(body, [
            'id',
            'goal',
            'skill_level',
            'current_skills',
            'match_percentage',
            'missing_skills',
            'steps',
        ]);
        const { data, error } = await supabase
            .from('roadmaps')
            .insert({ ...safeFields, user_id: user.id })
            .select()
            .single();
        if (error) throw error;
        return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
        const { id, ...rawUpdates } = await readJsonBody(req);
        if (!id) return res.status(400).json({ error: 'id is required' });
        const safeUpdates = pickFields(rawUpdates, [
            'goal',
            'skill_level',
            'current_skills',
            'match_percentage',
            'missing_skills',
            'steps',
        ]);
        const { data, error } = await supabase
            .from('roadmaps')
            .update({ ...safeUpdates, updated_at: new Date().toISOString() })
            .eq('id', id)
            .eq('user_id', user.id)
            .select()
            .single();
        if (error) throw error;
        return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
        const { id } = await readJsonBody(req);
        if (!id) return res.status(400).json({ error: 'id is required' });
        const { error } = await supabase.from('roadmaps').delete().eq('id', id).eq('user_id', user.id);
        if (error) throw error;
        return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
}

async function portfoliosRoute(req, res) {
    if (req.method === 'GET' && req.query.slug) {
        if (!ensureServerSupabaseConfigured(res)) return;
        const cleanSlug = String(req.query.slug).toLowerCase().replace(/[^a-z0-9-]/g, '');
        if (!cleanSlug) return res.status(400).json({ error: 'Invalid slug' });
        const { data, error } = await supabase
            .from('portfolios')
            .select('slug, name, title, bio, skills, experience, education, projects, social_links, theme, published, updated_at')
            .eq('slug', cleanSlug)
            .eq('published', true)
            .single();
        if (error || !data) return res.status(404).json({ error: 'Not found' });
        return res.status(200).json(data);
    }

    const user = await getAuthenticatedUser(req);
    if (!ensureServerSupabaseConfigured(res)) return;

    if (req.method === 'GET') {
        const { data, error } = await supabase.from('portfolios').select('*').eq('user_id', user.id).maybeSingle();
        if (error) throw error;
        return res.status(200).json(data || {});
    }

    if (req.method === 'POST' || req.method === 'PUT') {
        const body = await readJsonBody(req);
        const safeFields = pickFields(body, [
            'slug',
            'name',
            'title',
            'bio',
            'skills',
            'experience',
            'education',
            'projects',
            'social_links',
            'theme',
            'published',
        ]);
        if (safeFields.slug) {
            safeFields.slug = String(safeFields.slug).toLowerCase().replace(/[^a-z0-9-]/g, '');
        }
        const { data, error } = await supabase
            .from('portfolios')
            .upsert({ ...safeFields, user_id: user.id, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
            .select()
            .single();
        if (error) {
            if (error.code === '23505') {
                return res.status(409).json({ error: 'This portfolio URL slug is already taken. Please choose another.' });
            }
            throw error;
        }
        return res.status(200).json(data);
    }

    return res.status(405).json({ error: 'Method not allowed' });
}

async function userActivitiesRoute(req, res) {
    const user = await getAuthenticatedUser(req);
    if (!ensureServerSupabaseConfigured(res)) return;

    if (req.method === 'GET') {
        const { data, error } = await supabase
            .from('user_activities')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(20);
        if (error) throw error;
        return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
        const body = await readJsonBody(req);
        const safeFields = pickFields(body, ['id', 'type', 'title', 'details']);
        const { data, error } = await supabase
            .from('user_activities')
            .insert({ ...safeFields, user_id: user.id })
            .select()
            .single();
        if (error) throw error;
        return res.status(201).json(data);
    }

    return res.status(405).json({ error: 'Method not allowed' });
}

const routeMap = {
    'signup-request': signupRequest,
    'signup-verify': signupVerify,
    'password-reset-request': passwordResetRequest,
    'password-reset-complete': passwordResetComplete,
    'send-mail': sendMailRoute,
    'ai-status': aiStatusRoute,
    'ai-evaluate-interview': aiEvaluateInterviewRoute,
    'ai-analyze-resume': aiAnalyzeResumeRoute,
    'analyze-resume': aiAnalyzeResumeRoute,
    'ai-match-job': aiMatchJobRoute,
    'ai-generate-questions': aiGenerateQuestionsRoute,
    'ai-generate-roadmap': aiGenerateRoadmapRoute,
    profile: profileRoute,
    jobs: jobsRoute,
    saved_jobs: savedJobsRoute,
    job_matches: jobMatchesRoute,
    interviews: interviewsRoute,
    resumes: resumesRoute,
    roadmaps: roadmapsRoute,
    portfolios: portfoliosRoute,
    user_activities: userActivitiesRoute,
    'parse-resume': parseResumeHandler,
    'parse-resume-file': parseResumeHandler,
    health: (req, res) =>
        res.status(200).json({
            status: 'ok',
            service: 'CareerBoost AI Production API',
            timestamp: new Date().toISOString(),
            aiConfigured: getAiConfig().isConfigured,
            smtpConfigured: isSmtpConfigured(),
        }),
};

export default async function handler(req, res) {
    setCorsHeaders(req, res);
    const routeName = getRouteName(req);
    if (!routeName || routeName.includes('..')) {
        return res.status(404).json({ error: 'Not found' });
    }

    if (req.method === 'OPTIONS') {
        return res.status(204).end();
    }

    if (!checkRateLimit(req, res, routeName)) {
        return;
    }

    try {
        if (routeName !== 'parse-resume' && routeName !== 'parse-resume-file') {
            await parseRequestBody(req);
        }

        const routeHandler = routeMap[routeName];
        if (!routeHandler) {
            return res.status(404).json({ error: 'Not found' });
        }

        await routeHandler(req, res);
    } catch (error) {
        console.error(`API error for /api/${routeName}:`, error);
        if (!res.headersSent) {
            const message = error?.message || 'Internal server error';
            if (message === 'Unauthorized' || message === 'Invalid token') {
                return res.status(401).json({ error: message });
            }
            if (message === 'Request payload too large') {
                return res.status(413).json({ error: message });
            }
            if (message === 'Token expired' || message === 'Invalid JSON payload') {
                return res.status(400).json({ error: message });
            }
            return res.status(500).json({ error: message });
        }
    }
}