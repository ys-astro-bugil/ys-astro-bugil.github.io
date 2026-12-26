# Astro AI Gateway (prototype)

This is a minimal API gateway, not a hosted GPU and not a complete agent runtime. It connects the static Astro AI frontend to an OpenAI-compatible inference endpoint.

## Run locally

```bash
cd backend/astro-ai
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

Set environment variables from `.env.example` in your deployment platform. Do not commit `.env` or real tokens. Start:

```bash
uvicorn main:app --host 0.0.0.0 --port 8000
```

Configure `MODEL_BASE_URL` and `MODEL_NAME` for an OpenAI-compatible server such as vLLM or llama.cpp. The inference server must be running and reachable from this gateway. Kaggle/Colab notebook sessions are ephemeral and should not be treated as reliable public production servers.

## Important before public deployment

- Set `ASTRO_ACCESS_TOKEN` to a long random secret; the prototype uses one shared access token and is not suitable for multi-user production authentication.
- Restrict `ALLOWED_ORIGINS` to the exact website origin.
- Put the gateway behind HTTPS and rate limiting.
- For real Firebase authentication, verify Firebase ID tokens on the backend. Do not trust a user ID sent by the browser.
- Do not expose Firebase service-account keys or Supabase `service_role` keys in frontend code.
- Add per-user authorization, quotas, request logging with privacy controls, and abuse protection.
- File uploads and code execution are not implemented by this prototype. Do not execute model-generated code on the API host. Use isolated disposable containers with CPU, memory, network, disk, and time limits.
- Image generation is not implemented yet; connect a separately hosted image model service before enabling it.
- Persist chat history in Firestore/Supabase only after defining security rules and retention policy.

## Research mode policy

The system prompt is intentionally research-friendly: it avoids blanket refusals for sensitive academic topics and supports defensive/controlled research, while retaining boundaries against actionable real-world harm. A club or institutional affiliation does not make unrestricted deployment safe or remove the need for authorization, supervision, and applicable law.
