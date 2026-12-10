# Contributing to OmniChat

Thank you for considering contributing to **OmniChat**! Every contribution—from bug reports and documentation improvements to new provider adapters and frontend polish—helps keep OmniChat free, transparent, and accessible to everyone.

## Core Principles to Respect

Before submitting a change, please keep OmniChat's foundational guarantees in mind:

1. **₹0 Free-Tier Compatibility:** Features must run cleanly on Vercel Hobby, Supabase Free, local Ollama, and free-tier or BYOK cloud APIs without introducing paid-only dependencies or paywalls.
2. **Unified Model Selector:** Do not split local and cloud models into separate top-level tabs; keep them integrated in one unified selector.
3. **No Silent Local-to-Cloud Fallback:** Never automatically route a local model request to a cloud provider without explicit user consent.
4. **Security & Privacy:** Never log plaintext API keys, tokens, or user secrets. All BYOK keys must remain encrypted at rest using AES-GCM and protected by Supabase Row Level Security (RLS).

## Development Workflow

1. **Fork & Clone** the repository and create a descriptive branch from `main`:
   ```bash
   git checkout -b feat/short-description
   ```
2. **Environment Setup:** Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`. Never commit `.env` files.
3. **Code Quality:**
   - Keep backend modules cleanly separated by domain (`api/v1`, `services`, `repositories`, `providers`, `security`, etc.).
   - Keep frontend components modular under `src/components/` and pages under `src/pages/`.
   - Add or update unit/integration tests in `backend/tests/` and frontend test suites when modifying behavior.
4. **Documentation:** Update the relevant files in `docs/` if your change affects architecture, database schema, API endpoints, or deployment.
5. **Pull Request:**
   - Provide a clear summary of *what* changed and *why*.
   - Link any related issues.
   - Ensure all checks and tests pass locally before requesting review.

## License

By contributing to OmniChat, you agree that your contributions will be licensed under the [Apache License 2.0](./LICENSE).
