# Frontend

The existing HTML, CSS and browser JavaScript live in `public/`. `server.js` serves these files and forwards `/api/v1/*` requests to the backend. The visual design is unchanged.

Install and run this repository independently:

```bash
npm install
npm start
```

Open http://localhost:3000.

Optional: copy `.env.example` to `.env.development.local` and configure `FRONTEND_PORT`, `FRONTEND_HOST`, `BACKEND_URL`, and `BACKEND_API_PREFIX`. The default backend is http://127.0.0.1:4000. Keep `BACKEND_API_PREFIX` aligned with the backend's `API_PREFIX` when changing it.

The backend must also be running for form submissions. Point `BACKEND_URL` at its deployed URL when the services are hosted separately. For production, use `npm run start:prod` with environment variables supplied by your host. If hosting only `public/` as static files, configure your web host to proxy `/api/v1/*` to the backend.
