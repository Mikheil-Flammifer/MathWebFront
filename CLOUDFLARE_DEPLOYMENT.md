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
