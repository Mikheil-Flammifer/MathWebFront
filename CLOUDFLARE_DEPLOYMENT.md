# Cloudflare Workers deployment

The Worker forwards `/api/*` and `/uploads/*` to the Render backend. All other
paths serve the built frontend with single-page app fallback. Deploy this
configuration to the existing `mathable` Worker; keep its existing workers.dev
address and any other bindings or settings that apply to your account.

In the Cloudflare build settings, use `npm ci && npm run build` as the build
command and `npx wrangler deploy` as the deploy command. Set
`VITE_API_BASE_URL` to an empty value (or remove it from the build environment)
so requests use the same origin. Set the public Paddle build variables as
needed. Never put backend secrets in `VITE_*` variables.

On the Render backend set:

```
FRONTEND_URL=https://mathable.mikheilsimo.workers.dev
APP_BASE_URL=https://mathable.mikheilsimo.workers.dev
APP_COOKIES_SAME_SITE=Lax
```

Redeploy both services, sign in again at the workers.dev URL, and check that
login, refresh, media, and video playback work. The browser must request
`/api/...` on workers.dev; do not set `VITE_API_BASE_URL` to `/api`, because
the frontend already includes `/api` in request paths. Existing absolute media
URLs stored in data may still point to the old origin.

Cloudflare request-body limits may be smaller than the backend's 500 MB upload
limit. Check the active Cloudflare plan before relying on large video uploads.

## Authenticated origin rollout

Generate a random 32-byte secret encoded as 64 lowercase hexadecimal characters.
Store it as the Worker secret `WORKER_ORIGIN_SECRET` using Cloudflare secret
management, and set the same value as Render's `APP_WORKER_ORIGIN_SECRET`.
Never commit the value, use a build-time `VITE_*` variable, or put it in logs.

First deploy the Worker with the secret configured. It fails closed with HTTP
503 if the secret or Cloudflare visitor IP is unavailable. After checking Worker
requests, set Render's `APP_WORKER_ORIGIN_ENABLED=true` and
`SERVER_FORWARD_HEADERS_STRATEGY=none` and redeploy the backend. The backend
refuses startup if the secret or forwarding strategy is invalid. Once enabled,
direct requests are denied except POST `/api/paddle/webhook` (verified by the
existing Paddle signature validation) and GET health endpoints. Confirm webhook
delivery and health checks before and after rollout.

Verify the deployed path using two independent client networks, direct requests
without the secret, and forged forwarding and `X-Mathable-Client-IP` headers.
Check login, registration, password reset, checkout, media ranges and streaming.
Rotate the secret using coordinated deployments; changing one service alone
temporarily interrupts traffic.
