# We Are Back

![Web application](https://img.shields.io/badge/Web_application-1f6feb?style=flat-square)
![2026](https://img.shields.io/badge/2026-6e7781?style=flat-square)

Phone-first, single-user tracker for training, meal-prep nutrition and daily accountability.
Zero dependencies: Node ≥ 18 and a folder for data.

## Run locally

```bash
cp .env.example .env        # set APP_PASSWORD (8+ chars)
npm start                   # http://localhost:3000
npm run check               # syntax + logic + render smoke test
```

For local HTTP testing set `COOKIE_SECURE=false` (or leave it unset).

## Host it

Requirements: **HTTPS** (needed for login cookies, push notifications and installing to the home screen)
and a **persistent disk** mounted at `DATA_DIR`. Everything is stored in `DATA_DIR`:

| File | What |
|------|------|
| `state.json` | All your data |
| `backups/state-YYYY-MM-DD.json` | Daily snapshot, last 30 kept |
| `secret.json` | Session key + push (VAPID) keys. Losing it logs you out and needs push re-enabled |
| `push.json` | Subscribed devices |

Environment variables: `APP_PASSWORD` (required), `COOKIE_SECURE=true`, `PORT`, `DATA_DIR`, `VAPID_SUBJECT=mailto:you@…`.

### Docker (any VPS, Fly.io, Railway, Render…)

```bash
docker build -t we-are-back .
docker run -d --name wab -p 3000:3000 -v wab-data:/data \
  -e APP_PASSWORD='your-long-password' -e COOKIE_SECURE=true \
  -e VAPID_SUBJECT='mailto:you@example.com' we-are-back
```

Put it behind a reverse proxy with TLS (Caddy example: `wab.yourdomain.com { reverse_proxy localhost:3000 }`).
On PaaS hosts, attach a volume at `/data` — without it your data is wiped on every deploy.

## On your phone

1. Open the URL, log in.
2. **Add to Home Screen** (iPhone: Share → Add to Home Screen; Android: menu → Install app).
3. Open it from the icon → **Plan → Enable notifications** → **Send test**.
4. Optional backup alarms: **Plan → Subscribe** to the calendar feed.
   iPhone: turn **Remove Alerts OFF** for the subscribed calendar. Google Calendar ignores alerts in
   subscribed calendars, so on Android rely on push.

## Security model

- One password, checked on the server (constant-time). 5 wrong attempts → exponential lockout per IP.
- Session = HMAC-signed, `HttpOnly`, `SameSite=Strict` cookie, 30 days. Changing `APP_PASSWORD` invalidates all sessions and the calendar URL.
- State-changing requests from other origins are rejected; strict CSP, no inline scripts.
- The calendar feed uses a secret URL token (calendar apps can't log in). Treat that URL like a password.

## Changing the routine, dishes or schedule

Everything is editable in-app. For big changes: **Settings → Copy routine JSON** (or dishes/schedule),
ask Claude to rewrite it, then **Settings → Import JSON**. Partial imports never touch your logs.

Shop links use `https://www.s-kaupat.fi/hakutulokset?queryString={q}` by default. Change the template
in **Settings → Store** if S-kaupat changes it, or paste exact product URLs per product.
Prices are estimates. Tap a price in the shopping list to correct it.
