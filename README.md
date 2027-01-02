# BandLords

BandLords is an Indian rock and metal discovery and archive project. The **Master PRD v2.0** is the authoritative product specification. The [planning index](planning/README.md) is historical. See [DECISIONS.md](DECISIONS.md) for approved scope and [HANDOFF.md](HANDOFF.md) for current progress.

## Available today

- Guests can search bands, releases, tracks and gigs at `/explore` and filter by city or region. Both `/discover` and `/archives` redirect there with HTTP 307 and retain the query string.
- Band, release and track pages show catalogue details and credits. Track pages can link to external listening providers. The scene and genre directories group published bands.
- The `/gigs` calendar lists reviewed shows by IST date. Gig pages keep official entry information visible during lineup previews. Next selects another eligible act. Tickets recheck the current review before redirecting.
- `/library` stores followed bands, saved music, saved shows, legacy gig plans and collections in the current browser. Saved gigs refresh their status and schedule. Existing merchandise titles remain readable without listing links.
- `/submit` accepts listing corrections and playback reports with a private receipt. `/admin` supports curator review, publication and withdrawal with a configured database and Supabase Auth. The demo displays the forms with submissions disabled.

Preview identities, musician profiles, community workflows and merchandise are deferred. The public API no longer serves `/api/merch` or `/api/merch/:slug`. External consumer compatibility is unresolved.

## Planned work

Reviewed discovery, Gateway Tracks, inline lineup listening, verified show information, editorial features, Passport sync and expanded moderation require separate work. The [editorial references](db/references.md) await playback verification.

## Local development

Use Node.js 22.13 or newer. With `DATABASE_URL` unset in your environment and `.env.local`, start the demo.

```sh
npm ci
npm run dev
```

Open `http://127.0.0.1:3000/explore`. Express listens on `http://127.0.0.1:4000`. The local demo reads fictional catalogue data and uses `.bandlords-local/preview.sqlite`. Its Fault Lines cover is original generated artwork.

<details>
<summary>Demo artwork prompt</summary>

Use case: stylized-concept. Make a wide 3:2 original album artwork photograph for a fictional Indian progressive metal release entitled Fault Lines (do not render the title or any text). One enormous uneven black basalt monolith stands in weather-beaten abandoned basalt quarry terrain in the Western Ghats, with a thin irregular oxide-red mineral seam across the rock and light grey rolling mist behind it. Stark editorial black-and-white analogue mineral photography, tactile film grain, subtle rust only, dramatic tonal range with details in shadows, windswept ground. Main rock centred slightly right, visible detail at small thumbnail crops, no people, no lettering, no logos, no neon or graphic overlay. High-end underground rock album sleeve photography.

</details>

For an existing PostgreSQL catalogue, configure `DATABASE_URL` and `BANDLORDS_API_URL` as shown in [.env.example](.env.example). Run `npm run start:api` and `npm run start` in separate terminals after building. Public readers support the existing schema. Use [the disposable curator setup](db/README.md) for testing 006–008. Production requires separate approval.

## Verification

The [CI workflow](.github/workflows/ci.yml) runs on PRs to main and pushes to main. Both jobs use Node 22 and the npm lockfile. Reproduce them in a clean checkout with Node 22.13+, Bash, curl and netcat (`nc`).

```sh
npm ci
node_modules/.bin/next typegen
npm run typecheck
npm test
npm run test:postgres
bash tests/http.sh dev
npm run build
node_modules/.bin/playwright install --only-shell chromium
bash tests/http.sh start
```

The HTTP script starts Express with the synthetic catalogue in `tests/http-fixture.ts` and runs the route suite against Next.js. It stops both servers on exit. The production run checks legacy Library hydration, report prefilling, guest discovery, keyboard navigation and playback recovery at 360 and 1280 px in Chromium. The browser intercepts provider requests and simulates player events. No real recordings are used.

- For fixture errors, unset `DATABASE_URL`, use a checkout with only `.env.example` and free ports 3000 and 4000. To run `npm run test:integration` or `npm run test:browser` separately, set `BANDLORDS_ROUTE_TEST_URL` to the running Next.js origin backed by the HTTP fixture.
- For missing PostgreSQL tools, add `$(pg_config --bindir)` to PATH. CI uses PostgreSQL 16. The [migration contract](db/README.md) lists the required binaries and disposable cluster checks.
- For missing Chromium libraries on Linux, repeat the Playwright install with `--with-deps`.
