# BandLords

BandLords is an Indian rock and metal discovery and archive project. The **Master PRD v2.0** is the authoritative product specification. The [planning index](planning/README.md) is historical. See [DECISIONS.md](DECISIONS.md) for approved scope and [HANDOFF.md](HANDOFF.md) for current progress.

## Available today

- Guests can search bands, releases, tracks and gigs at `/explore` and filter by city or region. Both `/discover` and `/archives` redirect there with HTTP 307 and retain the query string.
- Band, release and track pages show catalogue details and credits. Track pages can link to external listening providers. The scene and genre directories group published bands.
- The `/gigs` calendar lists events by date. Gig pages show the lineup, status and source information, with official ticket links when available.
- `/library` stores followed bands, saved music, gig plans and collections in the current browser. Saved gigs refresh their status and schedule. Existing merchandise titles remain readable without listing links.

Preview identities, musician profiles, community workflows and merchandise are deferred. The public API no longer serves `/api/merch` or `/api/merch/:slug`. External consumer compatibility is unresolved.

## Planned work

The Phase 1 specification includes reviewed sound matches, Gateway Tracks, inline lineup listening, verified show information, editorial features, private Passport saves with optional account sync, submissions and administrative review. These require separate implementation and validation. The current catalogue uses publication flags and the demo contains fictional records.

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

For an existing PostgreSQL catalogue, configure `DATABASE_URL` and `BANDLORDS_API_URL` as shown in [.env.example](.env.example). Run `npm run start:api` and `npm run start` in separate terminals after building. Check the deployed schema before applying any SQL. The route changes require no migrations.

## Verification

```sh
npm run typecheck
npm test
npm run build
```

Run the build with the dev server stopped. The default tests cover catalogue, Express, preview logic and Library storage.

Run `npm run test:postgres` for the disposable migration rehearsal. See the [migration contract](db/README.md) for PostgreSQL prerequisites and recovery checks.

For the complete HTTP suite, start the demo in another terminal and run

```sh
BANDLORDS_ROUTE_TEST_URL=http://127.0.0.1:3000 npm run test:integration
```

The command fails if the URL is missing or the fixture is unavailable. To check the production build, run `npm run dev:api` and `npm run start` in separate terminals with `DATABASE_URL` unset, then repeat the integration command.

For hydrated Library coverage, run the Playwright MCP `browser_run_code_unsafe` tool with `filename` set to `tests/legacy-library.browser.js` relative to the repository root. It uses the demo at `http://127.0.0.1:3000` by default. For a different port, pass the file's async function to the same tool with the fixture origin as its second argument. The test seeds and closes an isolated browser context.
