# Security Policy

## Reporting a Vulnerability

We take the security of **OmniChat** and our users' data seriously. If you discover a security vulnerability, please **do not** disclose it in a public GitHub issue.

Instead, please report it responsibly:

1. Use **GitHub Private Vulnerability Reporting** (Security Advisories) on the repository if enabled.
2. Include as much detail as possible:
   - Affected component(s) or file paths
   - Steps to reproduce or proof-of-concept
   - Potential impact and any suggested remediation

We will acknowledge receipt within **72 hours**, investigate the report, and coordinate a fix and disclosure timeline with you.

---

## Core Security Architecture

### 1. AES-GCM Encryption for BYOK (Bring Your Own Key)

- User-supplied provider API keys (e.g., OpenRouter, Google Gemini, Groq) are encrypted at rest in PostgreSQL using authenticated **AES-GCM** encryption (`backend/app/security/`).
- Encryption keys (`ENCRYPTION_KEY`) are supplied strictly via environment variables and never stored in the database or source control.
- Decryption occurs in memory only for the duration of an outbound provider request.

### 2. Supabase Row Level Security (RLS)

- All user-owned tables (conversations, messages, documents, vector chunks, encrypted BYOK credentials, and personal usage records) are protected by PostgreSQL **Row Level Security (RLS)** policies tied to `auth.uid()`.
- Backend admin endpoints rely on explicit **backend-verified role/claim authorization** rather than client-side checks alone.
- `SUPABASE_SERVICE_ROLE_KEY` is restricted exclusively to trusted backend contexts and never exposed to the frontend bundle.

### 3. No Plaintext Key Logging

- Structured loggers, error handlers, and HTTP/SSE middleware must redact `Authorization` headers, `apikey` parameters, `ENCRYPTION_KEY`, and decrypted BYOK API keys.
- Exception tracebacks and client-facing error responses must never leak raw provider credentials or internal connection strings.

### 4. Local vs. Cloud Privacy Boundary

- Browser-to-Ollama inference communicates directly with the user's local Ollama daemon (`http://localhost:11434`) without routing prompts through cloud inference providers.
- OmniChat **never** performs silent local-to-cloud fallback.
