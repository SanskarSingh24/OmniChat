# OmniChat Architecture Overview

## 1. System Topology

OmniChat is designed as a **₹0 free-tier** open-source platform combining a static React SPA, a FastAPI modular monolith backend, Supabase managed services, and optional local browser-to-Ollama inference.

- **Frontend (`frontend/`):** React + Vite + TypeScript + Tailwind CSS v4
- **Backend (`backend/`):** Python FastAPI modular monolith deployed on Vercel Hobby (Fluid Compute)
- **Data & Auth (`supabase/`):** Supabase PostgreSQL, `pgvector`, Supabase Auth, and Supabase Storage
- **Local Runtime:** Direct browser-to-Ollama HTTP streaming (`http://localhost:11434`)
- **Cloud Providers:** OpenRouter, Google Gemini, and Groq via FastAPI SSE streaming

## 2. Core Architectural Rules

1. **Single Unified Model Selector:** Local (Ollama) and cloud models are presented in one unified dropdown/picker without separate "Local" vs. "Instant" tabs.
2. **Strict Local/Cloud Isolation:** Local model selections route directly from the browser to Ollama. There is **no silent local-to-cloud fallback**.
3. **Direct-to-Supabase Storage Uploads (3-Step RAG):** Avoids serverless payload limits by streaming uploads directly from the browser via signed URLs.
4. **Personal vs. Admin Separation:** Personal usage metrics live in the user dashboard; platform health and registry management live in a backend-verified Admin Dashboard.

## 3. Backend Modular Monolith Structure

| Module | Responsibility |
| --- | --- |
| `api/v1/` | Versioned FastAPI routers and SSE endpoints |
| `core/` | App configuration, structured logging, error contracts |
| `database/` | Async PostgreSQL connection pool and Supabase client factories |
| `auth/` | Supabase JWT validation and backend role/admin guards |
| `schemas/` & `models/` | Pydantic DTOs and database entity definitions |
| `repositories/` & `services/` | Data access and domain business logic |
| `providers/` & `ai_engine/` | Cloud adapter implementations and unified SSE streaming |
| `recovery/` | Provider/model health tracking and explicit recovery prompts |
| `documents/` & `rag/` | 3-step upload orchestration, chunking, embeddings, `pgvector` retrieval |
| `usage/` | Per-user token/request tracking |
| `admin/` | Admin-only model registry and platform health monitor |
| `security/` | AES-GCM BYOK encryption and log redaction |

## 4. Request Flows

- **Cloud Chat Flow:** `Browser -> FastAPI (/api/v1/chat/stream) -> ai_engine -> Cloud Provider -> SSE -> Browser`
- **Local Chat Flow:** `Browser -> Ollama (localhost:11434) -> Browser` (optional metadata sync to backend)
- **Document RAG Flow:** `Browser -> Request Signed URL -> Direct Upload to Supabase Storage -> Finalize & Embed -> pgvector`
