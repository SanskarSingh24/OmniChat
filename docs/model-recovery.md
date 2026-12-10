# Model Health & Recovery

## 1. Purpose

Free-tier cloud AI endpoints and local Ollama runtimes can experience rate limits (HTTP 429), cold starts, model deprecations, or temporary outages. OmniChat's `backend/app/recovery/` module and Admin Model Health Monitor handle failures transparently without violating user trust.

## 2. Core Recovery Rules

- **No Silent Local-to-Cloud Fallback:** If a user selects a local Ollama model and Ollama is offline or missing the model, OmniChat **never** silently redirects the prompt to a cloud provider. Instead, it presents explicit recovery actions (check Ollama daemon, check `OLLAMA_ORIGINS`, or manually switch models).
- **Explicit Cloud Recovery:** For cloud provider errors (rate limits, quota exhaustion, provider 5xx), the backend classifies the failure and surfaces clear status and user-selectable alternative models or retry guidance.

## 3. Health Monitoring Pipeline

- **Passive Telemetry:** Record latency, error codes, and streaming completion outcomes during normal cloud inference.
- **Active Probes (Admin):** Admin-triggered or scheduled lightweight health checks surfaced in the Admin Dashboard's **Model Health Monitor**.
- **Registry State Transitions:** Models can be flagged as `healthy`, `degraded`, or `unavailable` with diagnostic timestamps and reason codes.
