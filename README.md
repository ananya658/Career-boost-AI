# CareerBoost AI — Complete Full-Stack Production Implementation

CareerBoost AI is a modern, full-stack, AI-powered career development platform built with **React 19**, **TypeScript**, **Vite 7**, **Tailwind CSS v4**, **Node.js Serverless Backend**, and **Supabase PostgreSQL** with **Real-Time Data Streaming** and **Row Level Security (RLS)**.

---

## 🌟 Core Features & Backend Connectivity

### 1. 🎯 Job Matcher (`/jobs`)
- **Curated Positions & Custom JD Analyzer**: Matches candidates against an indexed tech positions catalog or parses custom pasted job descriptions.
- **Explainable Fit Scoring**: Calculates matched vs. missing skills with transparent fit verdicts.
- **PostgreSQL Persistence**: Saves custom job analyses to `job_matches` table and bookmarks to `saved_jobs` table.
- **Previous Analyses History**: Dedicated history tab allowing candidates to revisit and re-inspect past analyses.
- **Realtime Subscriptions**: Listens for live updates on `job_matches` and `saved_jobs` with proper subscription cleanup on unmount.

### 2. 📄 Resume Analyzer (`/resume`)
- **Multi-Format Ingestion**: Supports PDF, DOCX, and TXT uploads (up to 5MB) or raw pasted text with server-side document parsing.
- **ATS Scoring & Section Auditing**: Scans for action verbs, quantifiable metrics, contact info, and role-specific keywords.
- **Server AI Gateway Enhancement**: Privileged `/api/ai-analyze-resume` endpoint sends prompts to configured models (OpenAI, Gemini, Anthropic) while keeping API keys strictly on the server.
- **Fallback Transparency**: High-precision rule-based parser operates seamlessly when external AI keys are not configured.
- **Realtime History**: Saves every audit to the `resumes` table with cross-client realtime sync.

### 3. 🎙️ AI Interview Simulator (`/interview`)
- **Configurable Rounds**: Choose role, seniority level (Junior to Senior/Staff), question category (Comprehensive, Technical, Architecture, Behavioral), and question depth.
- **Real-Time Interactive Evaluation**: Evaluates candidate answers via `/api/ai-evaluate-interview`, providing scorecards with actionable strengths, gaps, and benchmark Staff-level answers.
- **Session History & Review**: Persists complete transcripts (questions, candidate answers, scores, and feedback) in `interviews`. Expandable cards allow full review of previous sessions.
- **Realtime Sync**: Subscribes to changes on the `interviews` table.

### 4. 🗺️ Career Roadmap Generator (`/roadmap`)
- **Multi-Phase Curriculum**: Generates foundational, architectural, and leadership milestones tailored to candidate goals.
- **Verified Documentation**: Every milestone is linked to official documentation (React, TypeScript, MDN, Docker, Node.js).
- **Milestone & Skill Tracking**: Checks off completed skills, persists progress to `roadmaps` and `progress` tables, and increments user XP via atomic PostgreSQL triggers.
- **Roadmap Management**: Switch between active track and "Saved Roadmaps" tab with deletion and selection capabilities.

### 5. 💼 Portfolio Builder (`/portfolio` & `/p/:slug`)
- **Live Interactive Editor**: Configure Bio, Experience, Education, Projects, and Social links.
- **Realtime PostgreSQL Persistence**: Saves changes automatically to the `portfolios` table.
- **Public Shareable Showcase**: Accessible at `/p/:slug` with responsive design and print-to-PDF formatting.
- **Export Utility**: One-click JSON export to backup or transfer portfolio data.

### 6. 📊 Real User Dashboard (`/dashboard`)
- **Zero Fabricated Metrics**: All statistics (Roadmap Progress, Resumes Scanned, Interviews Completed, Saved Jobs) are calculated from genuine PostgreSQL records.
- **Live Activity Feed**: Captures real user actions (`user_activities` table) with realtime cross-client updates.
- **Direct Navigation**: Actionable quick links route candidates directly to incomplete tasks.

---

## 🏗️ Architecture & Security

```
┌───────────────────────────────────────────────────────────┐
│                       Browser Client                      │
│      React 19 + TypeScript + Vite + Tailwind CSS v4       │
│  (AuthContext, Supabase Anon Client, Realtime Channels)   │
└──────────────┬──────────────────────────────┬─────────────┘
               │ HTTP /api/*                  │ Direct RLS
               ▼                              ▼
┌──────────────────────────────┐ ┌──────────────────────────┐
│  Secure Serverless Backend   │ │   Supabase PostgreSQL    │
│    (Node.js /api/functions)  │ │   - 11 Data Tables       │
│  - Multi-Provider AI Gateway │ │   - Row Level Security   │
│  - Document Extractor        │ │   - Realtime Broadcast   │
│  - Password Recovery Mailer  │ │   - XP Increment Triggers│
│  - Service Role Key (Admin)  │ │   - auth.users Sync      │
└──────────────┬───────────────┘ └──────────────────────────┘
               │
               ▼
┌──────────────────────────────┐
│     External Providers       │
│  - OpenAI / Gemini / Claude  │
│  - SendGrid / Custom SMTP    │
│  - Google OAuth              │
└──────────────────────────────┘
```

### Security Guarantees
1. **Never Expose Privileged Keys**: `SUPABASE_SERVICE_ROLE_KEY` and AI keys (`AI_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`) reside exclusively in server-side functions.
2. **Row Level Security (RLS)**: Enforced across all 11 tables. Users cannot read, modify, or delete another user's records (`auth.uid() = user_id`).
3. **Public Access Isolation**: Only published portfolios (`is_published = true`) and base job catalog entries are publicly readable.
4. **Token Verification**: Server-side functions authenticate callers via `supabase.auth.getUser(token)` and support sandboxed demo sessions.

---

## 🗄️ Database Schema & Migrations

The database is structured in `supabase/migrations/`:
- `supabase/migrations/20261029000001_initial_schema.sql`: Core schema for `profiles`, `user_stats`, `resumes`, `interviews`, `jobs`, `saved_jobs`, `job_matches`, `roadmaps`, `portfolios`, `progress`, and `user_activities`.
- `supabase/migrations/20261029000002_rls_and_realtime.sql`: RLS policies, indexing, atomic `increment_xp` function, user creation trigger on `auth.users`, and `supabase_realtime` publication enablement.
- `supabase-schema.sql`: Consolidated production schema for one-click execution in the Supabase Dashboard.

### Applying the Schema:
1. Open your **Supabase Dashboard** -> **SQL Editor**.
2. Click **New Query**, paste the contents of [`supabase-schema.sql`](supabase-schema.sql), and click **Run**.
3. Verify that the 11 tables appear in the **Table Editor** with RLS badges enabled.

---

## 🔐 Authentication Configuration

CareerBoost AI supports standard email/password authentication, email verification, password reset, and Google OAuth.

### 1. Supabase Dashboard URL Configuration
Navigate to your Supabase Dashboard (`https://supabase.com/dashboard/project/yikxzpitewkcrulypgol`) -> **Authentication** -> **URL Configuration**:
- **Site URL**: `https://career-boost-ai-nine.vercel.app` (or `http://localhost:5173` for local testing)
- **Redirect URLs**:
  - `https://career-boost-ai-nine.vercel.app/**`
  - `https://career-boost-ai-nine.vercel.app/auth/callback`
  - `https://career-boost-ai-nine.vercel.app/reset-password`
  - `http://localhost:5173/**`
  - `http://localhost:5173/auth/callback`
  - `http://localhost:5173/reset-password`

### 2. Google Cloud Console & Supabase OAuth Setup
1. Go to the [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
2. Configure your **OAuth consent screen** (External user type, app name "CareerBoost AI", user support email, and developer contact email).
3. Under **Credentials**, click **Create Credentials** -> **OAuth client ID**:
   - **Application type**: Web application
   - **Name**: `CareerBoost AI Web Client`
   - **Authorized JavaScript origins**:
     - `https://career-boost-ai-nine.vercel.app`
     - `https://yikxzpitewkcrulypgol.supabase.co`
     - `http://localhost:5173` (for local development)
   - **Authorized redirect URIs**:
     - `https://yikxzpitewkcrulypgol.supabase.co/auth/v1/callback`
4. Copy the generated **Client ID** and **Client Secret**.
5. In your Supabase Dashboard, navigate to **Authentication** -> **Providers** -> **Google**:
   - Toggle **Enable Sign in with Google** to ON.
   - Paste your **Client ID** and **Client Secret**.
   - Click **Save**.

### 3. Password Reset Flow
The application supports dual recovery paths:
- **Supabase Native**: When the user requests a reset email via Supabase, the email link contains an access token fragment (`#access_token=...&type=recovery`). The client `/reset-password` page detects this session and securely updates the password via `supabase.auth.updateUser()`.
- **Custom SMTP Mailer**: If SMTP credentials are configured in `.env`, the server signs a cryptographic reset token and dispatches a reset link pointing to `/reset-password?token=...`.

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

| Variable | Scope | Description | Required / Fallback |
| :--- | :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Client | Supabase Project URL (`https://xyz.supabase.co`) | Required for cloud persistence |
| `VITE_SUPABASE_ANON_KEY` | Client | Supabase Public Anon Key | Required for cloud persistence |
| `SUPABASE_SERVICE_ROLE_KEY` | Server | Supabase Admin Secret Key | Required for server administrative actions |
| `AI_PROVIDER` | Server | Provider name: `openai`, `gemini`, or `anthropic` | Defaults to `openai` |
| `AI_API_KEY` | Server | Unified API key for the chosen AI provider | Optional (falls back to rules engine) |
| `AI_MODEL_NAME` | Server | Model name (e.g. `gpt-4o-mini`, `gemini-1.5-flash`) | Optional (sensible default per provider) |
| `OPENAI_API_KEY` | Server | OpenAI key alternative to `AI_API_KEY` | Optional |
| `GEMINI_API_KEY` | Server | Google Gemini API key alternative | Optional |
| `ANTHROPIC_API_KEY` | Server | Anthropic Claude API key alternative | Optional |
| `SMTP_HOST` | Server | SMTP server host (e.g., `smtp.sendgrid.net`) | Optional (email verification/reset fallback) |
| `SMTP_PORT` | Server | SMTP port (e.g., `587`) | Optional |
| `SMTP_USER` | Server | SMTP username | Optional |
| `SMTP_PASS` | Server | SMTP password / API token | Optional |
| `SMTP_FROM` | Server | Sender address header | Optional |
| `APP_URL` | Server | Public canonical URL for generating email links | Defaults to `http://localhost:5173` |

---

## 🧪 Testing & Verification

Run the verification suite:

```bash
# 1. Run unit tests (logic, scoring, validation)
npm run test

# 2. Run ESLint check (0 errors, 0 warnings enforced)
npm run lint

# 3. Compile TypeScript and build production bundle
npm run build
```

---

## 🚀 Deployment Guide (Vercel + Supabase)

### Deploying to Vercel
1. Push your repository to GitHub.
2. In the [Vercel Dashboard](https://vercel.com), click **Add New** -> **Project** and select your repository.
3. Configure project settings:
   - **Framework Preset**: Vite
   - **Root Directory**: `./`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add the environment variables listed in the table above into the Vercel Project Settings.
5. Deploy. `vercel.json` automatically configures routes:
   - Requests matching `/api/*` are handled by `api/functions.js`.
   - All other requests serve the React Single Page Application via `dist/index.html`.

### Local Full-Stack Development
To run the full stack (Vite frontend + Node.js API router):
```bash
npm run dev
```
To run the frontend only:
```bash
npm run dev:vite
```
