# Feature: We Are Back — mobile training & nutrition tracker

## Objective
Phone-first web app that keeps one person accountable every day: 5-day gym routine with per-set
weight logging, meal-prep oriented diet control with macros, daily schedule with alarms, and
progress data used to improve week over week.

## Constraints
- Self-hosted, single user, server-side password (env `APP_PASSWORD`).
- Zero runtime dependencies (Node >= 18), JSON file persistence.
- Gym block max 2h including commute + shower (session ~75 min).
- Routine and dish pool fully editable in-app and via JSON import/export.

## TDD
Mode: off (no project config, greenfield). Checks: `node --check` on all JS, server smoke test via curl.

## Tasks
- [x] T1 Server: static files, password login, signed session cookie, rate limit, JSON state API, ICS feed
- [x] T2 Seed data: 5-day routine, dish pool, schedule, targets
- [x] T3 Client core: store + offline-tolerant sync, router, shared UI helpers
- [x] T4 Today view: streak, non-negotiables, next event, day score
- [x] T5 Train view: workout session, sets/weights, rest timer, overload hints, routine editor
- [x] T6 Fuel view: weekly rotation plan, daily eaten log, macros, prep/shopping list, dish editor
- [x] T7 Progress view: body weight trend, exercise progress, adherence heatmap, weekly review
- [x] T8 Schedule view: routine timeline, in-app notifications, ICS calendar subscription
- [x] T9 Settings: targets calculator, export/import, PWA manifest + service worker
- [x] T10 Docs: README with hosting steps, Dockerfile

## Acceptance criteria
- Login required for app and API; wrong password rejected; brute force throttled.
- Marking a set done and entering weight persists after reload.
- Exercise history chart shows weekly progression.
- ICS feed loads in a calendar app with alarms.

## Progress / evidence
See bottom of file after implementation.

### Evidence (2026-10-19)
- `npm run check`: syntax OK (17 files), simulated 3 weeks → overload progression, prep/shopping, streak, weekly advice, all 6 views render clean. PASSED.
- HTTP e2e (curl): unauth 302/401, wrong pw 401, lockout 429, session cookie, state PUT + 409 conflict, cross-origin 403, path traversal 404, ICS feed with VALARM, bad ICS token 404, daily backup written.
- Web push: aes128gcm payload decrypted by an RFC 8291 receiver; VAPID ES256 JWT verifies. Not tested against a real phone push service.
- Headless Chrome 390×844: login, start session, tick sets (rest timer), eat meal, all tabs screenshot; data persisted server-side; no JS errors.
- Added mid-task (user request): product catalog linked to S-kaupat (Prisma Kuopio), shopping list with packs + € estimate, pantry split.

### Next step
Deploy with HTTPS + persistent volume; enable push from the installed home-screen app; correct product prices after the first shop.
