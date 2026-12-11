# OmniChat — Every Model. One Workspace.

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-111110.svg)](./LICENSE)

**OmniChat** is an open-source, unified multi-model AI hub combining cloud providers (**Groq**, **Google Gemini**, **OpenRouter**, **NVIDIA NIM**, **Cohere**, and **Mistral AI**) with direct browser-to-Ollama local inference—built with zero subscriptions, zero paywalls, and strict local privacy.

---

## Key Features

- **Single-Row Chat Workspace (`/chat`):** Stream real-time Cloud SSE or direct browser-to-Ollama responses from a compact Gemini-style composer featuring an inline upward model selector (`UnifiedModelSelector`), Web Speech voice dictation (`VoiceWaveform`), and zero silent local-to-cloud fallback.
- **Document RAG & Unified Library (`/documents` & Chat Modal):** Drag-and-drop or browse PDF, DOCX, CSV, and TXT files (up to 50 MB) straight to private Supabase Storage, index 768-dim chunks in `pgvector`, inspect inline `[1]` source citations across both Cloud and Local Ollama chats, and browse uploaded docs + generated code outputs in **Library**.
- **Dynamic N-Model Battle Arena (`/arena`):** Compare 2 to N local or cloud models side by side in parallel (`Promise.allSettled`) with per-lane TTFT/total latency telemetry, responsive multi-column or horizontal scroll view, and winner selection.
- **Workspace Productivity & Governance:** Projects, Pinned & Searchable Conversations, Synced vs. Local-Only Privacy modes, Prompt Library, Custom Assistants, personal Usage Analytics (`/dashboard`), Role-Gated Admin Console (`/admin`), and Power Mode (AES-256-GCM encrypted BYOK keys).
- **Editorial Swiss UI & Motion System:** Warm beige/black/white design tokens (`#F5F3EE`, `#EFECE5`, `#FAF9F5`, `#111110`, `#B84A32` terracotta micro-accents, `#2D5A43` sage status) with GPU-composited transitions and `prefers-reduced-motion` support.

---

## Tech Stack & Monorepo Structure

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4 (`frontend/`) |
| **Backend** | Python 3.12 FastAPI modular monolith (`backend/`) |
| **Serverless Entry** | Vercel ASGI wrapper & monorepo config (`api/index.py`, `vercel.json`) |
| **Database, Auth, Storage & Vectors** | Supabase (PostgreSQL, Auth JWKS/JWT, Storage, `pgvector`) |
| **Local Inference** | Direct browser-to-Ollama (`http://localhost:11434`) |
| **Cloud Inference** | OpenRouter, Google Gemini, Groq, Mistral AI, NVIDIA NIM, Cohere (SSE) |

```text
OmniChat/
├── api/
│   └── index.py               # Vercel serverless FastAPI ASGI entrypoint
├── backend/
│   ├── app/
│   │   ├── ai_engine/         # Unified routing, SSE streaming & recovery
│   │   ├── api/v1/            # Versioned REST & SSE endpoints
│   │   ├── auth/              # Supabase JWKS/JWT verification (30s leeway) & RBAC
│   │   ├── core/              # Settings, CORS regex & logging
│   │   ├── database/          # User-scoped & service-role Supabase clients
│   │   ├── providers/         # OpenRouter, Gemini, Groq & OpenAI-compatible adapters
│   │   ├── rag/               # PDF/DOCX/CSV/TXT parsing, chunking & 768-dim embeddings
│   │   ├── repositories/      # RLS-scoped data access
│   │   ├── schemas/           # Pydantic models
│   │   ├── security/          # AES-256-GCM BYOK encryption & rate limiter
│   │   └── services/          # Business logic orchestration
│   ├── tests/                 # Backend automated test suite
│   └── requirements.txt
├── frontend/
│   ├── public/                # Static assets & favicon.svg
│   ├── src/
│   │   ├── components/        # Chat, models, landing, settings & UI primitives
│   │   ├── contexts/          # AuthContext
│   │   ├── hooks/             # Voice input, document upload, motion & count-up hooks
│   │   ├── pages/             # Landing, auth, onboarding, chat, arena, docs, dashboard, admin
│   │   ├── services/          # API, SSE stream, Ollama, Supabase & workspace clients
│   │   └── types/             # TypeScript domain contracts
│   └── package.json
├── supabase/
│   ├── migrations/            # Ordered PostgreSQL & pgvector migrations (0001–0007)
│   └── seed.sql               # Provider & model registry seed data
├── docs/                      # Architecture, DB, API, Security & Deployment docs
├── .python-version            # Python 3.12 runtime pin
├── requirements.txt           # Root Python dependencies for Vercel & .venv
├── start.ps1                  # Windows launcher (.venv -> Backend -> Frontend)
├── vercel.json                # Unified SPA + /api/* Vercel monorepo routing
├── CONTRIBUTING.md            # Contributing Guidelines, Code of Conduct & Security Policy
└── LICENSE                    # Apache License 2.0
```

---

## Local Development

Follow these three stages in order (**`.venv` -> `backend` -> `frontend`**).

### Prerequisites

- **Node.js** 20+ and `npm`
- **Python** 3.12
- **Supabase** project (with `supabase/migrations/` and `supabase/seed.sql` applied)
- **Ollama** (optional, for Step 4 local on-device AI)

### Step 1 — Virtual Environment (`.venv` at repo root)

Create and activate the root `.venv`, then install Python dependencies:

```powershell
# Windows PowerShell (from repo root)
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

> If PowerShell blocks script execution, run once:
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`

```bash
# macOS / Linux (from repo root)
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### Step 2 — Backend (FastAPI on port `8000`)

1. Copy `backend/.env.example` to `backend/.env` and fill in your required keys (`APP_ENV`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ENCRYPTION_KEY`, `FRONTEND_URL`, `CORS_ORIGINS`, plus optional provider fallback keys). Never commit `.env` files.
2. Start FastAPI from the repo root with `.venv` active:

```bash
uvicorn app.main:app --app-dir backend --reload --port 8000
```

3. Verify the health endpoint at [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health).

### Step 3 — Frontend (Vite + React on port `5173`)

1. Open a second terminal and navigate to `frontend`:

```bash
cd frontend
```

2. Copy `frontend/.env.example` to `frontend/.env` (or `frontend/.env.local`) and set:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_API_BASE_URL=http://localhost:8000/api/v1`
3. Install packages and start the dev server:

```bash
npm install
npm run dev
```

4. Open the app at [http://localhost:5173](http://localhost:5173).

Verify types and production bundling anytime inside `frontend/`:

```bash
npm run typecheck
npm run build
```

### Quick Start (Windows PowerShell)

Once `.venv`, `.env` files, and `frontend/node_modules` are in place, launch the entire stack in one command (**`.venv` -> `backend` -> `frontend`**) using `start.ps1`:

```powershell
.\start.ps1
```

This checks and activates `.venv`, starts the FastAPI backend in an `OmniChat Backend` window, waits 2 seconds, and opens the Vite frontend in an `OmniChat Frontend` window.

### Step 4 — Local Ollama (Optional)

If you want to run on-device models alongside cloud models:

1. Install [Ollama](https://ollama.com) and pull a model (for example, `ollama pull llama3.2`).
2. Allow your browser origin (`http://localhost:5173`) when running `ollama serve` (PowerShell example: `setx OLLAMA_ORIGINS "http://localhost:5173,https://*"` followed by restarting Ollama).
3. Select **Local AI** during onboarding or in Workspace Settings (`Power Mode` also lets you customize the Ollama URL).

---

## Production Deployment (Vercel Hobby)

OmniChat deploys as a single **Vercel Hobby** monorepo project (`vercel.json` builds `frontend/dist` and routes `/api/*` to `api/index.py` on Python 3.12):

1. Import the repository into Vercel with **Root Directory** set to `.` (repository root).
2. Add the required Environment Variables in **Vercel → Project Settings → Environment Variables**:
   - **Frontend:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (leave `VITE_API_BASE_URL` unset so production automatically uses relative `/api/v1`).
   - **Backend:** `APP_ENV` (`production`), `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ENCRYPTION_KEY`, `FRONTEND_URL`, `CORS_ORIGINS` (e.g. your deployed domain + `https://*.vercel.app`), plus any optional provider fallback keys.
3. In **Supabase → Authentication → URL Configuration**, add your production `https://<your-domain>.vercel.app` as **Site URL** and whitelist redirect URLs (`/onboarding`, `/chat`, `/update-password`).

---

## Documentation

- [Architecture Overview](./docs/architecture.md)
- [Database & Vector Schema](./docs/database.md)
- [API Reference](./docs/api.md)
- [Security & BYOK Encryption](./docs/security.md)
- [Deployment Guide (Vercel Hobby + Supabase Free)](./docs/deployment.md)
- [User Onboarding & Local Ollama Setup](./docs/onboarding.md)
- [Model Health & Recovery](./docs/model-recovery.md)

---

## Community, Security & License

Please review [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request—it consolidates our **Contributing Guidelines**, **Code of Conduct**, and **Security Policy** in one place.

Licensed under the [Apache License 2.0](./LICENSE).
