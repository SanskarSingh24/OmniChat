<div align="left">

# OmniChat

**A multimodal local & cloud AI workspace built so your workflow doesn't stop at a single provider's credit wall.**

[Live App](https://omnichat-studio.vercel.app) · [Privacy Policy](https://omnichat-studio.vercel.app/privacy) · [Contact](mailto:baghelsanskarsingh43@gmail.com)

</div>

---

## Overview

Working across modern LLMs usually means juggling half a dozen studio tabs, losing context when switching models, and hitting sudden rate limits or exhausted free-tier credits mid-session.

**OmniChat** unifies offline local inference (**Ollama**) and **6 cloud AI providers** inside a single Swiss-editorial interface with side-by-side **Arena** comparisons, multimodal **document RAG** and **voice input**, and encrypted **Power Mode (BYOK)** key management.

---

## Core Capabilities

| Capability | What It Does |
| :--- | :--- |
| **Local + Cloud AI** | Run offline models locally via **Ollama** alongside 6 cloud providers (**Google Gemini, Groq, Mistral AI, NVIDIA NIM, Cohere, OpenRouter**) from one model selector. |
| **Uninterrupted Multi-Provider Workflow** | Switch models and providers mid-thread across free-tier cloud APIs and local Ollama fallback, keeping chats moving when one provider hits quota, rate limits, or exhausted credits. |
| **Arena Mode** | Prompt multiple models simultaneously and compare responses side by side in real time inside a unified layout. |
| **Power Mode (BYOK)** | Supply your own provider API keys to unlock your personal quotas. Keys are encrypted with **AES-GCM** before database storage, decrypted only in server memory during active inference, and never returned in plaintext to the browser. |
| **Multimodal Workspace** | Upload documents for RAG-assisted conversations, use voice input, and maintain persistent thread history across sessions and devices. |
| **Swiss Editorial UI** | Clean typography, hairline borders, and a persistent light/dark theme toggle designed for long reading and coding sessions without visual clutter. |

---

## Supported Providers

| Mode | Provider | Role |
| :--- | :--- | :--- |
| **Local** | **Ollama** | Offline, on-device inference (default port `11434`) with no API credits required |
| **Cloud** | **Google Gemini** | Multimodal reasoning and general-purpose inference |
| **Cloud** | **Groq** | Low-latency cloud inference |
| **Cloud** | **Mistral AI** | Open-weight and instruction-tuned cloud models |
| **Cloud** | **NVIDIA NIM** | Hosted open-model inference endpoints |
| **Cloud** | **Cohere** | Enterprise text, chat, and retrieval-oriented models |
| **Cloud** | **OpenRouter** | Unified multi-model routing gateway |

---

## Architecture

```text
┌────────────────────────────────────────────────────────┐
│              Browser (React · TypeScript · Vite)       │
│     Swiss Editorial UI · Arena · Power Mode · /privacy │
└───────────────────────────┬────────────────────────────┘
                            │ HTTPS (TLS)
                            ▼
┌────────────────────────────────────────────────────────┐
│                   Vercel Deployment                    │
│   /*  ─────────────►  Frontend SPA (/index.html)       │
│   /api/(.*)  ──────►  FastAPI (/api/index.py, /api/v1) │
└───────────────┬────────────────────────┬───────────────┘
                │                        │
                ▼                        ▼
┌──────────────────────────────┐  ┌──────────────────────────┐
│          Supabase            │  │     Inference Layer      │
│  · Google & GitHub OAuth 2.0 │  │  · 6 Cloud AI Providers  │
│  · PostgreSQL + RLS          │  │  · Local Ollama (:11434) │
│  · AES-GCM Encrypted Keys    │  └──────────────────────────┘
└──────────────────────────────┘
```

---

## Repository Structure

```text
OmniChat/
├── api/
│   └── index.py              # Vercel serverless entrypoint for FastAPI
├── backend/                  # Python FastAPI backend (/api/v1)
│   └── .env                  # Local backend environment variables (gitignored)
├── frontend/                 # Vite + React + TypeScript application
│   ├── public/               # Static assets & Search Console verification file
│   └── src/
│       ├── components/       # OmniChatLogo, ThemeToggle, LandingFooter
│       └── pages/            # LoginPage, RegisterPage, PrivacyPolicy (/privacy)
└── vercel.json               # /api/(.*) rewrite + SPA fallback to /index.html
```

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite
- **Backend:** Python, FastAPI (`/api/v1`)
- **Authentication & Database:** Supabase Auth (Google OAuth 2.0, GitHub OAuth 2.0), PostgreSQL with Row-Level Security (RLS)
- **Local Inference:** Ollama
- **Security:** AES-GCM symmetric encryption for Power Mode API keys, TLS in transit
- **Hosting:** Vercel (SPA + Serverless Python Functions)

---

## Local Development

### Prerequisites
- Node.js (LTS) & `npm`
- Python 3.10+
- A Supabase project with Google and/or GitHub OAuth configured
- *(Optional)* [Ollama](https://ollama.com/) installed locally for offline inference on port `11434`

### 1. Backend Setup

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

```bash
# Windows (PowerShell)
.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate
```

Install the backend dependencies from your project's requirements file, create `backend/.env`, and configure:
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key (keep server-side only)
- `ENCRYPTION_KEY` — Symmetric key used for AES-GCM encryption of Power Mode API keys
- Your Supabase project URL / public keys and any default cloud provider API keys required by your environment

Start the FastAPI server locally (via `uvicorn`) against your configured port.

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Verify types and production build before pushing:

```bash
npm run typecheck   # tsc --noEmit
npm run build       # tsc -b && vite build
```

---

## Security & Privacy

OmniChat is designed around minimal data collection and strict workspace isolation:

- **OAuth Scopes:** Requests only basic identity scopes (`openid`, `email`, `profile`) via Google and GitHub OAuth. No access is requested for Gmail, Google Drive, Contacts, or private GitHub repositories.
- **Row-Level Security (RLS):** PostgreSQL policies isolate threads, comparisons, and settings per authenticated user.
- **Encrypted BYOK Storage:** Power Mode API keys are encrypted at rest using **AES-GCM**, decrypted strictly in server memory for active inference calls, and never exposed in plaintext to the client.
- **Minimal Browser Storage:** Uses functional auth tokens and `localStorage` for theme/model preferences only—no advertising cookies or cross-site trackers.
- **Google API Policy Compliance:** Adherence to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy) (including Limited Use requirements) is documented at [`/privacy`](https://omnichat-studio.vercel.app/privacy).
- **Data Deletion:** Users can delete individual threads and saved keys in-app, revoke OAuth access directly in Google/GitHub account settings, or request full account deletion by emailing `baghelsanskarsingh43@gmail.com`.

---

## Deployment

OmniChat deploys as a unified frontend + serverless API on **Vercel**:

1. `vercel.json` routes `/api/(.*)` to `/api/index.py` first, then falls back all non-API paths (`/((?!api/).*)`) to `/index.html` so direct visits to `/privacy`, `/login`, and `/register` resolve cleanly.
2. Add `SUPABASE_SERVICE_ROLE_KEY`, `ENCRYPTION_KEY`, and your Supabase/provider environment variables under **Vercel → Settings → Environment Variables**.
3. Keep the Google Search Console HTML verification file inside `frontend/public/` so domain ownership stays active for Google Brand Verification.

---

## Operated By

**Sanskar's Org.** · [omnichat-studio.vercel.app](https://omnichat-studio.vercel.app) · [baghelsanskarsingh43@gmail.com](mailto:baghelsanskarsingh43@gmail.com)