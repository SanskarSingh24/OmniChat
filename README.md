# OmniChat — All AI. One Platform. Free for Everyone.

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](./LICENSE)

**OmniChat** is an open-source, unified multi-model AI platform built to give everyone free, transparent access to local and cloud AI models without subscriptions, paywalls, or artificial fragmentation.

---

## Core Design Principles

- **₹0 Free-Tier First:** Built from the ground up to operate cleanly on free infrastructure tiers (Vercel Hobby + Supabase Free + Ollama + free-tier cloud providers + Bring Your Own Key). No subscriptions, no paywalls, and no credit-card gates.
- **Single Unified Model Selector:** Every available model—whether running locally via Ollama or in the cloud via OpenRouter, Google Gemini, or Groq—appears in **one unified model selector**. There are no separate "Local" vs. "Instant/Cloud" tabs.
- **No Silent Local-to-Cloud Fallback:** User privacy and routing expectations are strictly respected. When a local model is selected, OmniChat never silently falls back to a cloud provider if the local runtime is unavailable; instead, it surfaces clear, actionable recovery guidance.
- **3-Step Direct-to-Supabase Storage Uploads (RAG):** Document uploads use signed upload URLs (`request upload URL -> direct browser upload to Supabase Storage -> finalize & index into pgvector`) so large files never bottleneck serverless API functions.
- **Voice Prompt Input:** Native browser voice input lets users dictate prompts directly into the unified chat composer.
- **Clear Separation of Personal vs. Admin Surfaces:**
  - **Personal Usage Dashboard:** Every user tracks their own token consumption, request history, and model preferences.
  - **Backend-Verified Admin Dashboard & Model Health Monitor:** Strictly gated by backend role/claim verification, providing platform-wide provider health checks, model registry controls, and recovery/fallback diagnostics.

---

## Architecture & Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React + Vite + TypeScript + Tailwind CSS v4 |
| **Backend** | Python FastAPI (modular monolith architecture) |
| **Database, Auth, Storage & Vectors** | Supabase (PostgreSQL, Supabase Auth, Supabase Storage, `pgvector`) |
| **Local Inference** | Direct browser-to-Ollama inference (`http://localhost:11434`) |
| **Cloud Inference** | OpenRouter, Google Gemini, Groq streamed via Server-Sent Events (SSE) |
| **Hosting** | Vercel Hobby (Frontend static/SPA + FastAPI serverless via Fluid Compute) |

---

## Repository Structure

```text
omnichat/
├── frontend/                  # React + Vite + TypeScript + Tailwind CSS v4 SPA
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/        # common/, chat/, models/, dashboard/
│       ├── pages/             # landing/, auth/, onboarding/, dashboard/, chat/, documents/, admin/
│       ├── hooks/
│       ├── services/
│       ├── contexts/
│       └── types/
├── backend/                   # Python FastAPI modular monolith
│   ├── app/
│   │   ├── api/v1/            # Versioned HTTP & SSE endpoints
│   │   ├── core/              # Settings, logging, exceptions, lifecycle
│   │   ├── database/          # Async DB engine, session & Supabase clients
│   │   ├── auth/              # JWT verification & role guards
│   │   ├── schemas/           # Pydantic request/response contracts
│   │   ├── models/            # SQLAlchemy / domain models
│   │   ├── repositories/      # Data access layer
│   │   ├── services/          # Business logic orchestration
│   │   ├── providers/         # OpenRouter, Gemini, Groq adapters
│   │   ├── ai_engine/         # Unified routing & SSE streaming engine
│   │   ├── recovery/          # Cloud model health & explicit recovery logic
│   │   ├── documents/         # 3-step direct-to-Supabase upload orchestration
│   │   ├── rag/               # Chunking, embeddings & pgvector retrieval
│   │   ├── usage/             # Personal usage tracking & metering
│   │   ├── admin/             # Backend-verified admin controls & health monitor
│   │   └── security/          # AES-GCM BYOK encryption & secret redaction
│   └── tests/                 # Automated backend test suite
├── supabase/
│   ├── migrations/            # Ordered PostgreSQL & pgvector schema migrations
│   └── seed.sql               # Initial AI provider & model registry seed data
├── docs/                      # Architecture, DB, API, Security, Deployment & Onboarding docs
├── LICENSE                    # Apache License 2.0
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
└── SECURITY.md
```

---

## Local Setup (Placeholders)

> **Note:** Package manifests (`package.json`, `pyproject.toml`) and application code will be added in subsequent setup steps.

### 1. Prerequisites

- **Node.js** 20+ and `npm`
- **Python** 3.11+
- **Supabase** project (or local Supabase CLI)
- **Ollama** (optional, for local browser-to-Ollama inference)

### 2. Environment Configuration

Copy the environment templates and fill in your local credentials (never commit `.env` files):

```bash
# Backend
cp backend/.env.example backend/.env

# Frontend
cp frontend/.env.example frontend/.env
```

### 3. Backend (FastAPI) — Planned Commands

```bash
cd backend
python -m venv .venv
# Activate your virtual environment, then install dependencies once pyproject.toml/requirements.txt is added
uvicorn app.main:app --reload --port 8000
```

### 4. Frontend (Vite + React) — Planned Commands

```bash
cd frontend
# Install dependencies once package.json is added
npm run dev
```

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

## Contributing & License

Contributions are warmly welcomed! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) and our [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) before opening a pull request. For security disclosures, see [SECURITY.md](./SECURITY.md).

Licensed under the [Apache License 2.0](./LICENSE).
