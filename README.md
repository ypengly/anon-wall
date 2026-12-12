# ANON WALL

Real-time anonymous message wall. Host creates a room → participants scan the QR → pick a fake name → messages appear live on the host's big screen.

**Stack:** React + TypeScript + Tailwind + Vite · Node + Express + Socket.IO · PostgreSQL (optional; falls back to in-memory) · qrcode.react

## Run locally
```bash
cp .env.example server/.env     # set DATABASE_URL, or leave empty for in-memory mode
npm run install:all
npm run dev                     # client :5173, server :4000
```
**Testing with phones:** the QR encodes the host page's origin. Open the host page using your computer's LAN IP (e.g. `http://192.168.1.20:5173`), not `localhost`, and keep phone + computer on the same Wi-Fi.

## Database
`database/schema.sql` is applied automatically on server start when `DATABASE_URL` is set. Works with any Postgres, including Supabase (use its connection string; set `PGSSL=true`).

## Deploy (single service — Render / Railway / Fly)
1. `npm run install:all && npm run build`
2. `npm start` — Express serves `client/dist` plus the API and Socket.IO on `$PORT`.
3. Env vars: `DATABASE_URL`, `PGSSL=true` if required, `PORT`.
4. Use HTTPS and a host with WebSocket support. Run one instance (rate-limit and presence state are per-process).

## Security notes
- Host actions require a private token (stored only as a SHA-256 hash server-side, kept in the host's browser localStorage).
- Messages are sanitized server-side and rendered as text by React; per-socket cooldown + per-minute cap; HTTP rate limit on room creation.
- Participants only receive public room data; host token hash is never sent.
- "Anonymous" means no public identity is shown — not guaranteed technical anonymity.

## Layout
`client/` (pages, components, hooks, services, styles) · `server/src/` (routes, socket, services, config) · `database/` · `shared/`
