# Database, RLS & Storage Schema

## 1. Platform & Extensions

- **Engine:** Supabase PostgreSQL (Free Tier)
- **Extensions:**
  - `pgcrypto` (`gen_random_uuid()` and cryptographic primitives)
  - `vector` (`pgvector` `vector(768)` embeddings and HNSW cosine similarity indexing)
- **Migrations:**
  - [`supabase/migrations/0001_initial_schema.sql`](../supabase/migrations/0001_initial_schema.sql)
  - [`supabase/migrations/0002_storage_documents.sql`](../supabase/migrations/0002_storage_documents.sql)
- **Seed Data:** [`supabase/seed.sql`](../supabase/seed.sql)

OmniChat has **strictly zero subscription, payment, or billing tables**.

---

## 2. Schema Overview

| Table | Purpose | Scope / Access |
| --- | --- | --- |
| `public.profiles` | User preferences (`selected_mode`, `enabled_modes`, `default_model`, `privacy_mode`), onboarding flags, and `role` (`user` \| `admin`) | User owns row (`SELECT`, `UPDATE`) |
| `public.ai_providers` | Registry of providers (`ollama`, `openrouter`, `gemini`, `groq`) and health status | Authenticated `SELECT` (enabled); admin/service write |
| `public.ai_models` | Unified model registry combining local and cloud models (`access_mode`, capabilities, health) | Authenticated `SELECT` (enabled); admin/service write |
| `public.user_api_keys` | AES-GCM encrypted BYOK credentials (`encrypted_key`, `key_hint` last 4 chars) | User-owned CRUD |
| `public.local_connections` | Browser-to-Ollama connection URL and detected local models JSONB | User-owned CRUD |
| `public.projects` | Logical workspace folders for conversations and documents | User-owned CRUD |
| `public.conversations` | Chat threads optionally linked to a project and `active_model_id` | User-owned CRUD |
| `public.messages` | Chat messages (`system`, `user`, `assistant`) with latency and token metadata | User-owned CRUD |
| `public.documents` | Uploaded RAG document metadata, MIME type, size, storage path, and indexing status | User-owned CRUD |
| `public.document_chunks` | Chunked document text, JSONB metadata, and `vector(768)` embeddings with HNSW cosine index | User-owned CRUD |
| `public.saved_prompts` | Reusable user prompt templates | User-owned CRUD |
| `public.custom_assistants` | User-defined system prompts and preferred default models | User-owned CRUD |
| `public.usage_logs` | Per-user request outcomes (`success`, `error`, `recovered`), latency, and token metrics | User `SELECT` & `INSERT` |
| `public.rate_limits` | Fixed/sliding window keys for stateless Vercel serverless rate limiting | `service_role` only |
| `public.audit_logs` | Administrative and security audit trail | `service_role` only |

### Triggers & Functions

- **`public.handle_updated_at()`**: Automatically updates `updated_at = NOW()` on `profiles`, `user_api_keys`, `local_connections`, `projects`, `conversations`, and `documents`.
- **`public.prevent_profile_role_escalation()`**: Blocks `authenticated` or `anon` roles from altering `profiles.role` during updates.
- **`public.handle_new_user()`**: `SECURITY DEFINER` trigger on `auth.users` (`AFTER INSERT`) that provisions a `public.profiles` row populated with `email`, `display_name`, and `avatar_url`.

---

## 3. Row Level Security (RLS) Model

- RLS is enabled on **every table** in `public`.
- Policies use `(select auth.uid())` so PostgreSQL evaluates the auth context once per statement for better query planning.
- **Role Self-Escalation Prevention:** `profiles` `UPDATE` is guarded both by an RLS `WITH CHECK` clause requiring `role` to match the existing stored value and by the `trg_profiles_prevent_role_escalation` trigger. Admin elevation must be performed via the Supabase SQL Editor or backend `service_role`.
- **Service-Only Tables:** `rate_limits` and `audit_logs` have RLS enabled with zero client policies, ensuring `anon` and `authenticated` JWTs cannot read or mutate them.
- **BYOK Secrecy:** `user_api_keys.encrypted_key` stores only AES-GCM ciphertext encrypted by the backend; plaintext keys are never persisted or logged.

---

## 4. Private Storage Bucket (`user-documents`)

Configured in [`0002_storage_documents.sql`](../supabase/migrations/0002_storage_documents.sql):

- **Bucket ID:** `user-documents` (`public = false`)
- **Max File Size:** 50 MB (`52428800` bytes)
- **Allowed MIME Types:**
  - `application/pdf`
  - `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
  - `text/csv`
  - `text/plain`
- **Object Isolation Policies (`storage.objects`):** Authenticated users can `INSERT`, `SELECT`, and `DELETE` only inside their own `{user_id}/*` folder prefix:
  ```sql
  bucket_id = 'user-documents'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
  ```

---

## 5. Running Migrations in Supabase SQL Editor

1. Open your Supabase project dashboard and navigate to **SQL Editor**.
2. Run [`supabase/migrations/0001_initial_schema.sql`](../supabase/migrations/0001_initial_schema.sql) to enable extensions, create all tables, indexes, triggers, and RLS policies.
3. Run [`supabase/migrations/0002_storage_documents.sql`](../supabase/migrations/0002_storage_documents.sql) to create the private `user-documents` bucket and Storage RLS policies.
4. Run [`supabase/seed.sql`](../supabase/seed.sql) to populate the initial `ai_providers` and `ai_models` registry.
5. (Optional) To promote a user to admin for testing the Admin Dashboard, run in the SQL Editor:
   ```sql
   UPDATE public.profiles
   SET role = 'admin'
   WHERE email = 'admin@example.com';
   ```
