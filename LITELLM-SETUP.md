# LiteLLM Gateway Setup (Option 1)

This repo now assumes you run LiteLLM as your gateway and issue a single virtual key per user. Follow the steps below to deploy LiteLLM and connect it to Middle Auth.

## 1. Deploy LiteLLM

You can run LiteLLM anywhere (Docker, VM, Render, Fly, etc.). Example Docker command:

```bash
docker run -d \
  --name litellm \
  -p 4000:4000 \
  -v $(pwd)/litellm.config.yaml:/app/litellm.config.yaml \
  -e LITELLM_MASTER_KEY=sk-litellm-master \
  ghcr.io/berriai/litellm:main \
  --port 4000 \
  --config /app/litellm.config.yaml
```

Alternatively, install directly:

```bash
pip install litellm
litellm --port 4000 --config litellm.config.yaml
```

## 2. Sample `litellm.config.yaml`

```yaml
general_settings:
  master_key: ${LITELLM_MASTER_KEY}   # Used for /manage/keys and admin access
  reuse_existing_key: true           # Makes POST /manage/keys idempotent per key_name
  drop_params: true

litellm_params:
  timeout: 600

router_settings:
  default:
    - model: vertex_gemini/gemini-1.5-pro
      api_key: ${VERTEX_API_KEY}
      api_base: https://generativelanguage.googleapis.com/v1beta

callback_settings:
  callbacks:
    - name: supabase-usage
      url: https://<your-edge-function-url>/litellm-usage
      headers:
        apikey: ${SUPABASE_SERVICE_ROLE_KEY}
```

> Replace `${VERTEX_API_KEY}` with whatever upstream provider you want LiteLLM to call (Gemini, OpenAI, Anthropic, etc.). The callback endpoint should insert usage via `public.log_api_usage`—you can implement it as a Supabase Edge Function or any HTTPS handler that has access to the service role key.

## 3. Middle Auth Environment Variables

Update `.env` (or your deployment secrets):

```
LITELLM_API_BASE_URL=http://localhost:4000
LITELLM_ADMIN_KEY=sk-litellm-master
SUPABASE_SERVICE_ROLE_KEY=...    # already required
```

`LITELLM_API_BASE_URL` points to your LiteLLM instance. `LITELLM_ADMIN_KEY` is the same value you set as `master_key` in the config—it authorizes calls to `/manage/keys` and `/manage/keys/revoke`.

## 4. How the Flow Works Now

1. User signs in to the Middle Auth desktop auth page.
2. During the `/auth/desktop/callback` handler, the server checks `public.api_keys`; if no LiteLLM key exists for the user it calls `/manage/keys`, hashes the response, stores only the prefix + hash, and includes the plaintext key in the redirect back to the desktop app.
3. Dayad Desktop reads the `litellm_key` parameter from the callback URL, stores it locally, and uses it for all gateway traffic. (The API Keys UI still lists the key so admins can rotate or revoke it later.)
4. When you revoke the key from the UI, the dashboard calls `/manage/keys/revoke` and deletes the stored hash so a fresh key can be minted on the next auth flow.
5. Configure LiteLLM callbacks to post usage data back to Supabase, and hook those into `public.log_api_usage` to keep `account_balance` in sync.

With this setup you get per-user LiteLLM keys, Supabase-backed hashing/logging, and no changes to the Dyad client. Rotate/revoke keys either from this UI or via the LiteLLM admin endpoints.
