# Security Architecture

## 1. Threat Model & Guarantees

OmniChat handles user conversations, uploaded documents, and optional user-supplied third-party AI API keys (BYOK). All sensitive operations adhere to defense-in-depth principles.

## 2. BYOK Encryption (AES-GCM)

- **Algorithm:** AES-GCM authenticated encryption via `backend/app/security/`.
- **Key Management:** Master key is loaded solely from `ENCRYPTION_KEY` in the runtime environment.
- **Storage:** Only ciphertext, nonce/IV, and key version metadata are stored in PostgreSQL.
- **Zero Plaintext Exposure:** Keys are never returned to the frontend after creation and never written to application logs.

## 3. Authentication & Authorization

- **JWT Verification:** FastAPI validates Supabase Auth JWTs on protected routes.
- **Row Level Security (RLS):** Database queries enforce per-user isolation at the PostgreSQL layer.
- **Admin Verification:** Admin routes (`/api/v1/admin/*`) enforce backend role/claim checks (`auth/` + `admin/`), never trusting client-side route guards alone.

## 4. Secret Redaction & Logging

- Logging filters strip `Authorization`, `apikey`, `ENCRYPTION_KEY`, and provider API keys (`OPENROUTER_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, and user BYOK keys).
- Error responses sanitize upstream provider errors before returning them to clients.

## 5. Local Privacy Guarantee

- Browser-to-Ollama traffic stays strictly between the user's browser and `http://localhost:11434`.
- OmniChat prohibits silent local-to-cloud fallback.
