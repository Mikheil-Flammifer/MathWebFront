# Production deployment

The frontend is a static Vite app served by an unprivileged Nginx container.
Build-time `VITE_*` values are public and embedded in the browser bundle. Never
put API keys, webhook secrets, or other server credentials in them.

## Configuration

Copy `.env.production.example` to `.env.production` and set the real values:

- `VITE_API_BASE_URL`: HTTPS API origin, without a path or trailing slash,
  for example `https://api.example.com`. This is also included in the
  container's Content Security Policy. Rebuild when it changes.
- `VITE_PADDLE_ENV`: `production` for live payments or `sandbox` for staging.
- `VITE_PADDLE_CLIENT_TOKEN`: the corresponding public Paddle client token.
- `VITE_SENTRY_DSN` and `VITE_SENTRY_ENVIRONMENT`: optional browser reporting.

Configure the backend for production separately. Its CORS allowed origins
must include the exact HTTPS frontend origin, and its cookie and Paddle settings
must match the deployment. The frontend and API should use the same registrable
domain for the backend's secure `SameSite=Lax` cookies. Configure Paddle's
approved domain, checkout URL, and webhook on the backend and with Paddle.

## Build and run

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up --build -d
```

The container listens on `127.0.0.1:8081`. Put a TLS reverse proxy in front of
it and forward the original host and protocol; do not expose that port directly.
Configure HTTPS and HTTP-to-HTTPS redirects at the proxy. Add HSTS there after
confirming HTTPS works for the intended domains.

Before release, check `/healthz`, client-side route refreshes, browser console
and network errors, login, session refresh and logout, avatar upload, video
playback, and a Paddle sandbox checkout with webhook-driven access. Verify these
again with the actual production domains and configuration. Browser Content
Security Policy restrictions may need adjustment for the actual media or payment
providers; allow only the origins in use.

## Staging checks

The staging workflow uses GitHub environment variables `E2E_APP_URL` and
`E2E_API_URL`, and secrets `E2E_EMAIL` and `E2E_PASSWORD`. Use a dedicated
non-admin test account. Keep any Sentry source-map upload token in CI secrets,
never in a `VITE_*` value.
