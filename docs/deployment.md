# Deployment Guide (Vercel Hobby + Supabase Free)

OmniChat is engineered to run at **₹0/month** on **Vercel Hobby** (with Fluid Compute) and **Supabase Free**.

## 1. Supabase Free Setup

1. Create a new Supabase project.
2. Enable the `pgvector` extension in PostgreSQL.
3. Run migrations from `supabase/migrations/` in order.
4. Apply `supabase/seed.sql` to populate the initial AI provider and model registry.
5. Create the private Storage bucket for RAG documents and configure RLS policies.
6. Collect `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `DATABASE_URL`.

## 2. Vercel Hobby Deployment (Frontend + FastAPI Backend)

### Frontend (`frontend/`)
- Framework preset: **Vite**
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables (from `frontend/.env.example`):
  - `VITE_API_BASE_URL`
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

### Backend (`backend/`)
- Runtime: Python FastAPI serverless deployment utilizing **Vercel Hobby Fluid Compute** for streaming SSE responses.
- Environment variables (from `backend/.env.example`):
  - `APP_ENV=production`
  - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`
  - `ENCRYPTION_KEY` (generate a secure 32-byte key)
  - Optional platform-level fallback/free-tier keys: `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`
  - `FRONTEND_URL` (deployed frontend origin for strict CORS)

## 3. Post-Deployment Verification

- Verify `GET /api/v1/health` responds `200 OK`.
- Verify SSE streaming works end-to-end without buffering.
- Verify 3-step signed upload to Supabase Storage completes directly from the browser.
- Verify CORS and Ollama local origin connectivity from the deployed frontend.
