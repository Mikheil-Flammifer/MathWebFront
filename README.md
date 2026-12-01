# Mathable frontend

React and Vite frontend for Mathable. The API is a separate Spring application.

Install dependencies with `npm ci`, then run `npm run dev`. The development
server proxies `/api` to `http://localhost:8080` by default; set
`DEV_PROXY_TARGET` in `.env.development` to change it. Run `npm test`,
`npm run lint`, and `npm run build` to check changes.

See [DEPLOYMENT.md](DEPLOYMENT.md) for production configuration and deployment.
