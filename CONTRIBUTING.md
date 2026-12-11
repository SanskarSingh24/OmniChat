# Contributing to OmniChat

Thank you for considering contributing to **OmniChat**! Every contribution—from bug fixes and documentation updates to new provider adapters and UI refinements—helps keep OmniChat free, transparent, and accessible to everyone.

## Table of Contents

- [1. Contributing Guidelines](#1-contributing-guidelines)
- [2. Code of Conduct](#2-code-of-conduct)
- [3. Security Policy](#3-security-policy)

---

## 1. Contributing Guidelines

### Core Principles

Before submitting a change, please preserve OmniChat's foundational guarantees:

1. **₹0 Free-Tier Compatibility:** Features must run cleanly on Vercel Hobby, Supabase Free, local Ollama, and free-tier or BYOK cloud APIs without introducing paid-only dependencies or paywalls.
2. **Unified Model Selector:** Keep local and cloud models integrated in one unified searchable selector rather than splitting them into separate top-level mode tabs.
3. **No Silent Local-to-Cloud Fallback:** Never automatically route a local Ollama request to a cloud provider when local inference is unavailable.
4. **Security & Privacy:** Never log plaintext API keys, tokens, or user secrets. All BYOK keys must remain encrypted at rest using AES-256-GCM and protected by Supabase Row Level Security (RLS).

### Development Workflow

1. **Fork & Branch:** Create a descriptive branch from `main`:
   ```bash
   git checkout -b feat/short-description
   ```
2. **Local Setup (`.venv` -> `backend` -> `frontend`):**
   - **Step 1 — Root `.venv`:**
     ```powershell
     # Windows PowerShell
     python -m venv .venv
     .\.venv\Scripts\Activate.ps1
     pip install -r requirements.txt
     ```
     ```bash
     # macOS / Linux
     python3 -m venv .venv
     source .venv/bin/activate
     pip install -r requirements.txt
     ```
   - **Step 2 — Backend:** Copy `backend/.env.example` to `backend/.env`, populate required keys, and run `uvicorn app.main:app --app-dir backend --reload --port 8000` (from repo root with `.venv` active).
   - **Step 3 — Frontend:** In a second terminal, `cd frontend`, copy `frontend/.env.example` to `frontend/.env`, run `npm install`, then `npm run dev`. Never commit `.env` files or real credentials.
3. **Code Quality:**
   - Keep backend modules cleanly separated by domain (`api/v1`, `services`, `repositories`, `providers`, `rag`, `security`).
   - Keep frontend components modular under `frontend/src/components/` and pages under `frontend/src/pages/`.
   - Add or update tests in `backend/tests/` when modifying API or service behavior.
5. **Pre-PR Verification Checks:**
   - **Frontend Typecheck & Build** (from `frontend/`):
     ```bash
     npm run typecheck
     npm run build
     ```
   - **Backend Entrypoint & Tests** (with dev dependencies installed):
     ```powershell
     .\.venv\Scripts\python.exe -c "from api.index import app; print('OK')"
     .\.venv\Scripts\python.exe -m pytest backend/tests -v
     ```
6. **Pull Request Checklist:**
   - [ ] Clear summary of *what* changed and *why*.
   - [ ] Relevant files in `docs/` updated if architecture, schema, API, or deployment behavior changed.
   - [ ] Zero secrets, `.env` values, or untracked build outputs included.
   - [ ] `npm run typecheck` and `npm run build` pass with exit code `0`.

### License Agreement

By contributing to OmniChat, you agree that your contributions will be licensed under the [Apache License 2.0](./LICENSE).

---

## 2. Code of Conduct

### Our Pledge

We as members, contributors, and leaders pledge to make participation in the **OmniChat** community a harassment-free experience for everyone, regardless of age, body size, visible or invisible disability, ethnicity, sex characteristics, gender identity and expression, level of experience, education, socio-economic status, nationality, personal appearance, race, caste, color, religion, or sexual identity and orientation.

We pledge to act and interact in ways that contribute to an open, welcoming, diverse, inclusive, and healthy community.

### Our Standards

Examples of behavior that contributes to a positive environment for our community include:

- Demonstrating empathy and kindness toward other people
- Being respectful of differing opinions, viewpoints, and experiences
- Giving and gracefully accepting constructive feedback
- Accepting responsibility and apologizing to those affected by our mistakes, and learning from the experience
- Focusing on what is best not just for us as individuals, but for the overall community

Examples of unacceptable behavior include:

- The use of sexualized language or imagery, and sexual attention or advances of any kind
- Trolling, insulting or derogatory comments, and personal or political attacks
- Public or private harassment
- Publishing others' private information, such as a physical or email address, without their explicit permission
- Other conduct which could reasonably be considered inappropriate in a professional setting

### Enforcement Responsibilities

Project maintainers are responsible for clarifying and enforcing our standards of acceptable behavior and will take appropriate and fair corrective action in response to any behavior that they deem inappropriate, threatening, offensive, or harmful.

Project maintainers have the right and responsibility to remove, edit, or reject comments, commits, code, wiki edits, issues, and other contributions that are not aligned to this Code of Conduct, and will communicate reasons for moderation decisions when appropriate.

### Scope

This Code of Conduct applies within all community spaces, and also applies when an individual is officially representing the community in public spaces.

### Enforcement

Instances of abusive, harassing, or otherwise unacceptable behavior may be reported to the project maintainers via GitHub Issues or by contacting the repository maintainers privately through GitHub Security Advisories / repository contact channels. All complaints will be reviewed and investigated promptly and fairly.

### Attribution

This Code of Conduct is adapted from the [Contributor Covenant](https://www.contributor-covenant.org), version 2.1.

---

## 3. Security Policy

### Supported Versions

Security fixes are applied to the active `main` branch of OmniChat.

### Reporting a Vulnerability

We take the security of **OmniChat** and our users' data seriously. If you discover a security vulnerability, please **do not** disclose it in a public GitHub issue.

Instead, report it responsibly:

1. Use **GitHub Private Vulnerability Reporting** (Security Advisories) on the repository if enabled.
2. Include as much detail as possible:
   - Affected component(s) or file paths
   - Steps to reproduce or proof-of-concept
   - Potential impact and any suggested remediation

We will acknowledge receipt within **72 hours**, investigate the report, and coordinate a fix and disclosure timeline with you.

### Core Security Architecture & Secret Handling

1. **AES-256-GCM Encryption for BYOK (Bring Your Own Key):**
   - User-supplied provider API keys (`openrouter`, `gemini`, `groq`, `mistral`, `nvidia`, `cohere`) are encrypted at rest in PostgreSQL using authenticated **AES-256-GCM** encryption (`backend/app/security/`).
   - `ENCRYPTION_KEY` is supplied strictly via environment variables and never stored in the database or source control.
   - Decryption occurs in memory only for the duration of an authorized outbound provider request.
2. **Supabase Row Level Security (RLS):**
   - User-owned tables (conversations, messages, projects, documents, vector chunks, encrypted BYOK credentials, saved prompts, custom assistants, and usage logs) are protected by PostgreSQL **Row Level Security (RLS)** policies tied to `auth.uid()`.
   - Admin endpoints enforce explicit **backend-verified role authorization** rather than client-side checks alone.
   - `SUPABASE_SERVICE_ROLE_KEY` is restricted strictly to trusted backend server contexts and never exposed to the frontend bundle.
3. **No Plaintext Secret Exposure:**
   - Structured loggers, error handlers, and HTTP/SSE responses redact `Authorization` headers, `apikey` parameters, `ENCRYPTION_KEY`, and decrypted API keys.
   - `.env`, `.env.local`, `.env.production`, `.venv/`, and build artifacts are ignored via `.gitignore` and must never be committed.
4. **Local vs. Cloud Privacy Boundary:**
   - Browser-to-Ollama inference communicates directly with the user's local Ollama daemon (`http://localhost:11434`) without routing prompts through cloud inference providers.
   - OmniChat **never** performs silent local-to-cloud fallback.
