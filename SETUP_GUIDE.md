# Anaya AI Screener — Local Setup Guide

## Prerequisites

- **Node.js 18+** — download from https://nodejs.org (LTS version)
- A terminal / command prompt

---

## Step 1 — Get your API keys

You need accounts for these services. All have generous free tiers.

| Service | What it does | Get key at |
|---|---|---|
| **Gemini** | Main AI brain | https://aistudio.google.com/app/apikey |
| **Groq** | Fallback AI + speech-to-text | https://console.groq.com |
| **ElevenLabs** | Voice output (TTS) | https://elevenlabs.io → Profile → API Keys |
| **Supabase** | Database | https://supabase.com → New Project → Settings → API |
| **Resend** | OTP emails | https://resend.com *(optional — see bypass below)* |

> **💡 Quick start tip:** You can skip Resend entirely.
> Use email `test@gmail.com` and OTP code `123456` to bypass email verification.

---

## Step 2 — Set up Supabase

1. Go to https://supabase.com → **New Project**
2. Once created, go to **Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon (public) key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY`
3. Go to **SQL Editor** and run this entire block to create all tables:

```sql
-- Sessions table
create table sessions (
  id uuid primary key default gen_random_uuid(),
  candidate_name text,
  candidate_email text,
  status text default 'in_progress',
  ended_at timestamptz,
  created_at timestamptz default now()
);

-- Transcript entries (one row per turn)
create table transcript_entries (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions(id),
  role text,
  text text,
  turn_index int,
  timestamp_ms bigint,
  created_at timestamptz default now()
);

-- Assessments
create table assessments (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions(id),
  verdict text,
  verdict_reason text,
  overall_score numeric,
  tone_badge text,
  tone_description text,
  red_flags jsonb default '[]',
  standout_moments jsonb default '[]',
  integrity_signals jsonb default '{}',
  created_at timestamptz default now()
);

-- Dimension scores (5 per assessment)
create table dimension_scores (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid references assessments(id),
  session_id uuid references sessions(id),
  dimension text,
  score numeric,
  evidence_quote text,
  notes text
);

-- OTP verifications
create table otp_verifications (
  id uuid primary key default gen_random_uuid(),
  email text,
  otp text,
  expires_at timestamptz,
  created_at timestamptz default now()
);

-- Enable RLS and allow all (tighten later in production)
alter table sessions enable row level security;
alter table transcript_entries enable row level security;
alter table assessments enable row level security;
alter table dimension_scores enable row level security;
alter table otp_verifications enable row level security;

create policy "allow all" on sessions for all using (true) with check (true);
create policy "allow all" on transcript_entries for all using (true) with check (true);
create policy "allow all" on assessments for all using (true) with check (true);
create policy "allow all" on dimension_scores for all using (true) with check (true);
create policy "allow all" on otp_verifications for all using (true) with check (true);
```

---

## Step 3 — Fill in `.env.local`

Open the `.env.local` file in the project folder and paste your keys:

```env
GEMINI_API_KEY=your_gemini_key_here
GROQ_API_KEY=your_groq_key_here
ELEVENLABS_API_KEY=your_elevenlabs_key_here

NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

RESEND_API_KEY=re_...   # optional

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## Step 4 — Install & Run

Open a terminal in the project folder and run:

```bash
npm install
npm run dev
```

Then open your browser at: **http://localhost:3000**

---

## Testing the app

1. Enter any name and use email `test@gmail.com`
2. When asked for OTP, enter `123456`
3. Allow microphone access when prompted
4. Speak your answers — Anaya will respond with voice

---

## Common issues

| Problem | Fix |
|---|---|
| `GEMINI_API_KEY not set` error | Make sure `.env.local` is in the project root, not inside `src/` |
| Mic not working | Make sure browser has microphone permission (click the lock icon in address bar) |
| Supabase errors | Double-check you ran the SQL to create the `sessions` table |
| ElevenLabs voice silent | Check API key; free tier has 10k characters/month |
| Port 3000 in use | Run `npm run dev -- -p 3001` to use port 3001 |

---

## Project structure

```
src/
├── app/
│   ├── page.tsx              ← Landing / login page
│   ├── miccheck/             ← Mic test before interview
│   ├── interview/            ← Main interview screen
│   ├── report/[sessionId]/   ← Assessment report
│   ├── dashboard/            ← HR dashboard
│   └── api/
│       ├── chat/             ← AI conversation endpoint
│       ├── assess/           ← Scoring endpoint
│       ├── tts/              ← Text-to-speech (ElevenLabs)
│       ├── transcribe/       ← Speech-to-text (Groq Whisper)
│       ├── otp/send/         ← Send OTP email
│       └── otp/verify/       ← Verify OTP
├── hooks/                    ← Audio, speech recognition, integrity
├── lib/                      ← Gemini client, Supabase client
└── types/                    ← TypeScript types
```
