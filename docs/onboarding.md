# User Onboarding & Local Ollama Setup

## 1. Onboarding Goals

OmniChat's onboarding flow (`frontend/src/pages/onboarding/`) guides new users from sign-up to their first prompt in under two minutes, whether they choose free cloud models, BYOK, or local Ollama inference.

## 2. Onboarding Steps

1. **Account Creation:** Sign in via Supabase Auth (email/OAuth).
2. **Choose Inference Setup (Optional / Combinable):**
   - **Free Cloud Models:** Immediately available via OpenRouter, Gemini, or Groq free tiers.
   - **Bring Your Own Key (BYOK):** Enter personal provider keys (encrypted via AES-GCM on save).
   - **Local Ollama:** Connect directly to `http://localhost:11434` from the browser.
3. **Unified Model Selector Tour:** Explain that all detected local models and configured cloud models appear together in a single unified model picker.
4. **Voice Input & Document RAG Quickstart:** Optional introduction to voice prompt dictation and 3-step document uploads.

## 3. Local Ollama Prerequisites (`OLLAMA_ORIGINS`)

Because the browser communicates directly with Ollama:

- Install Ollama from [ollama.com](https://ollama.com).
- Pull at least one model (e.g., `ollama pull llama3.2`).
- Configure `OLLAMA_ORIGINS` to allow the OmniChat frontend origin (e.g., `http://localhost:5173` or your deployed Vercel domain) so browser CORS requests succeed.
- If Ollama is unreachable when a local model is selected, OmniChat displays actionable troubleshooting steps rather than silently switching to a cloud model.
