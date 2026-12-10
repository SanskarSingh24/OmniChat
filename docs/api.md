# API Reference (v1)

Base URL (local): `http://localhost:8000/api/v1`

## 1. Conventions

- **Authentication:** Bearer JWT issued by Supabase Auth (`Authorization: Bearer <access_token>`).
- **Streaming:** Cloud inference endpoints return `text/event-stream` (Server-Sent Events).
- **Error Format:** Consistent JSON error envelope with machine-readable code, message, and optional recovery action.

## 2. Planned Endpoint Groups

- **Health & Meta (`/health`)**
  - `GET /health` — Service liveness and dependency status.
- **Auth & Profile (`/auth`, `/me`)**
  - `GET /me` — Current authenticated user profile and role verification.
- **Models & Providers (`/models`)**
  - `GET /models` — Unified list of enabled cloud and local model definitions.
- **Chat & Cloud Inference (`/chat`)**
  - `POST /chat/stream` — Stream cloud model responses via SSE (with optional RAG context).
  - `GET /conversations`, `GET /conversations/{id}`, `DELETE /conversations/{id}` — Conversation history CRUD.
- **BYOK Credentials (`/keys`)**
  - `GET /keys`, `POST /keys`, `DELETE /keys/{provider}` — Manage AES-GCM encrypted user API keys (never returns plaintext keys).
- **Documents & RAG (`/documents`)**
  - `POST /documents/upload-url` — Step 1: Request signed Supabase Storage upload URL.
  - Direct `PUT` from browser to Supabase Storage — Step 2: Upload file directly.
  - `POST /documents/{id}/finalize` — Step 3: Trigger parsing, chunking, embedding, and `pgvector` indexing.
  - `GET /documents`, `DELETE /documents/{id}` — Manage user documents.
- **Personal Usage (`/usage`)**
  - `GET /usage/summary` — Personal token, request, and model breakdown metrics.
- **Admin (`/admin`)** *(Backend-verified admin role required)*
  - `GET /admin/health-monitor` — Provider and model health diagnostics.
  - `PATCH /admin/models/{id}` — Enable/disable or update model registry entries.
